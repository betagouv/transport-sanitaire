import assert from "node:assert/strict";
import { test } from "node:test";
import { Recherche } from "../server/recherche.mjs";

function réponse() {
  return {
    statut: 200,
    enTêtes: {},
    set(nom, valeur) {
      this.enTêtes[nom] = valeur;
      return this;
    },
    status(statut) {
      this.statut = statut;
      return this;
    },
    json(corps) {
      this.corps = corps;
      return this;
    },
  };
}

function baseAvec(résultat) {
  const appels = [];
  return {
    appels,
    async query(requête, paramètres) {
      appels.push({ requête, paramètres });
      if (résultat instanceof Error) throw résultat;
      return { rows: [résultat] };
    },
  };
}

test("recherche le nom normalisé, le FINESS et les catégories sans interpolation", async () => {
  const base = baseAvec({
    lot: "test",
    total: 1,
    resultats: [{ eg: "210987558" }],
  });
  const traitement = new Recherche(base).sites();
  const res = réponse();
  await traitement(
    { body: { q: "CHRU de Dîjon", filtre: "hospital", offset: 0 } },
    res,
  );
  assert.deepEqual(base.appels[0].paramètres, [
    "chru de dijon",
    "chu:* & dijon:*",
    ["Sanitaire"],
    0,
    "chu dijon",
  ]);
  assert.match(base.appels[0].requête, /adresse_recette\.perimetre/);
  assert.equal(res.enTêtes["Cache-Control"], "no-store");
  assert.deepEqual(res.corps, {
    lot: "test",
    total: 1,
    resultats: [{ eg: "210987558" }],
    recherche: true,
  });
  await traitement(
    { body: { q: "210987558", filtre: "hospital", offset: 0 } },
    réponse(),
  );
  assert.equal(base.appels[1].paramètres[0], "210987558");
});

test("parcourt les services de l’organisme demandé sans présélection ni fusion", async () => {
  const resultats = [
    { uid: "27/1418", eg: "210987558" },
    { uid: "27/30208", eg: "210987558" },
  ];
  const base = baseAvec({
    lot: "test",
    établissement: true,
    total: 307,
    resultats,
  });
  const traitement = new Recherche(base).services();
  const res = réponse();
  await traitement({ body: { q: "", ej: "210780581", offset: 8 } }, res);
  assert.deepEqual(base.appels[0].paramètres, ["210780581", "", "", 8, "ej"]);
  assert.match(base.appels[0].requête, /s\.gestionnaire = m\.ej/);
  assert.match(base.appels[0].requête, /u\.activites > 0/);
  assert.deepEqual(res.corps, {
    lot: "test",
    total: 307,
    resultats,
    recherche: true,
  });
  await traitement(
    { body: { q: "Dialyse", eg: "210987558", offset: 0 } },
    réponse(),
  );
  assert.equal(base.appels[1].paramètres[2], "(dialyse:* | hemodialyse:*)");
});

test("distingue saisie trop courte, résultat vide, panne et établissement inconnu", async () => {
  const base = baseAvec({ lot: "test", total: 0, resultats: [] });
  const res = réponse();
  await new Recherche(base).sites()(
    { body: { q: "C", filtre: "hospital", offset: 0 } },
    res,
  );
  assert.deepEqual(res.corps, { total: 0, resultats: [], recherche: false });
  assert.equal(base.appels.length, 0);
  await new Recherche(base).sites()(
    { body: { q: "CH", filtre: "hospital", offset: 0 } },
    res,
  );
  assert.equal(res.corps.recherche, true);
  const indisponible = réponse();
  await new Recherche(baseAvec(new Error("information privée"))).sites()(
    { body: { q: "CH", filtre: "hospital", offset: 0 } },
    indisponible,
  );
  assert.equal(indisponible.statut, 503);
  assert.deepEqual(indisponible.corps, { erreur: "Données indisponibles." });
  const inconnu = réponse();
  await new Recherche(
    baseAvec({ lot: "test", établissement: false }),
  ).services()({ body: { q: "", eg: "210987558", offset: 0 } }, inconnu);
  assert.equal(inconnu.statut, 404);
});

test("refuse les paramètres malformés et n'exécute aucune requête", async () => {
  const base = baseAvec({});
  for (const body of [
    undefined,
    { q: "CH", filtre: "hospital", offset: -8 },
    { q: "CH", filtre: "hospital", offset: 9 },
    { q: "x".repeat(121), filtre: "all", offset: 0 },
    { q: "CH", filtre: "cab", offset: 0 },
  ]) {
    const res = réponse();
    await new Recherche(base).sites()({ body }, res);
    assert.equal(res.statut, 400);
  }
  const res = réponse();
  await new Recherche(base).services()(
    { body: { q: "", eg: "' OR 1=1", offset: 0 } },
    res,
  );
  assert.equal(res.statut, 400);
  assert.equal(base.appels.length, 0);
});

test("empêche de confondre le site et l’organisme", async () => {
  const base = baseAvec({ lot: "essai", total: 0, resultats: [] });
  const requete = new Recherche(base).services();
  for (const choix of [
    {},
    { eg: "060020047", ej: "630786754" },
    { ej: 630786754 },
  ]) {
    const res = réponse();
    await requete({ body: { ...choix, q: "", offset: 0 } }, res);
    assert.equal(res.statut, 400);
  }
  assert.equal(base.appels.length, 0);
  await requete({ body: { eg: "060020047", q: "", offset: 0 } }, réponse());
  assert.equal(base.appels[0].paramètres[4], "eg");
});

test("distingue la recherche directe et le filtre d’un établissement", async () => {
  const base = baseAvec({ lot: "test", total: 0, resultats: [] });
  const requete = new Recherche(base).servicesDirects();
  await requete({ body: { q: "D", offset: 0 } }, réponse());
  assert.equal(base.appels.length, 0);
  await requete({ body: { q: "Di", offset: 0 } }, réponse());
  assert.equal(base.appels[0].paramètres[1], "(di:* | hemodi:*)");
});
