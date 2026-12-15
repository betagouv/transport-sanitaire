import assert from "node:assert/strict";
import { test } from "node:test";
import {
  Diffusions,
  LecteurDesDiffusions,
} from "../server/journal/diffusions.mjs";

const liste = [
  { establishment_id: "12", date: "2026-11-18" },
  { establishment_id: "13", date: "2026-12-01" },
];

test("distingue les établissements déployés au jour demandé", () => {
  const diffusions = new Diffusions(liste);
  assert.deepEqual(diffusions.deployesAu("2026-11-17"), []);
  assert.deepEqual(diffusions.deployesAu("2026-11-18"), ["12"]);
  assert.deepEqual(diffusions.deployesAu("2026-12-02"), ["12", "13"]);
  assert.equal(diffusions.compteLe("12", "2026-11-17"), false);
  assert.equal(diffusions.compteLe("12", "2026-11-18"), true);
  assert.equal(diffusions.compteLe("13", "2026-12-01"), true);
  assert.equal(diffusions.compteLe("14", "2026-12-02"), false);
});

test("garde les établissements choisis dans la barre de filtres", () => {
  const diffusions = new Diffusions(liste);
  const deployes = (filters) =>
    diffusions.dansLaSelection(filters).deployesAu("2026-12-02");
  assert.deepEqual(deployes({}), ["12", "13"]);
  assert.deepEqual(deployes({ establishment_ids: ["13", "14"] }), ["13"]);
  assert.deepEqual(deployes({ service_keys: ['["12","s1"]'] }), ["12"]);
  assert.deepEqual(
    deployes({ establishment_ids: ["12"], service_keys: ['["13","s1"]'] }),
    [],
  );
});

test("lit la liste sous le jeton du journal puis la garde en cache", async () => {
  const appels = [];
  const lecteur = new LecteurDesDiffusions(
    "jeton-du-journal",
    async (url, options) => {
      appels.push({ url, options });
      return {
        ok: true,
        json: async () => ({ diffusions: liste }),
      };
    },
  );
  const premiere = await lecteur.lire();
  const seconde = await lecteur.lire();
  assert.equal(appels.length, 1);
  assert.equal(
    appels[0].url.href,
    "https://simulateur.transportsanitaire.beta.gouv.fr/api/journal/v1/diffusions",
  );
  assert.equal(
    appels[0].options.headers.Authorization,
    "Bearer jeton-du-journal",
  );
  assert.equal(appels[0].options.redirect, "error");
  assert.deepEqual(premiere, seconde);
  assert.equal(premiere.absence, null);
  assert.deepEqual(premiere.diffusions.deployesAu("2026-12-02"), ["12", "13"]);
});

test("nomme l’absence quand le simulateur refuse la lecture", async () => {
  const refus = new LecteurDesDiffusions("jeton-du-journal", async () => ({
    ok: false,
    status: 401,
  }));
  const lues = await refus.lire();
  assert.equal(lues.diffusions, null);
  assert.equal(lues.absence, "La lecture des diffusions est refusée.");

  const enPanne = new LecteurDesDiffusions("jeton-du-journal", async () => ({
    ok: false,
    status: 503,
  }));
  const indisponibles = await enPanne.lire();
  assert.equal(indisponibles.diffusions, null);
  assert.equal(indisponibles.absence, "La liste des diffusions ne se lit pas.");
});

test("nomme l’absence quand le simulateur ne répond pas", async () => {
  const lecteur = new LecteurDesDiffusions("jeton-du-journal", async () => {
    throw new Error("fetch failed");
  });
  const lues = await lecteur.lire();
  assert.equal(lues.diffusions, null);
  assert.equal(lues.absence, "La liste des diffusions ne se lit pas.");
});

test("nomme l’absence quand la réponse ne suit pas le contrat", async () => {
  for (const reponse of [
    { diffusions: [{ establishment_id: "12" }] },
    { diffusions: [{ establishment_id: "12", date: "2026-02-31" }] },
    { diffusions: "12" },
    [],
  ]) {
    const lecteur = new LecteurDesDiffusions("jeton-du-journal", async () => ({
      ok: true,
      json: async () => reponse,
    }));
    const lues = await lecteur.lire();
    assert.equal(lues.diffusions, null);
    assert.equal(lues.absence, "La réponse des diffusions est inattendue.");
  }
});

test("nomme l’absence quand le jeton manque", async () => {
  const lues = await new LecteurDesDiffusions(undefined).lire();
  assert.equal(lues.diffusions, null);
  assert.equal(lues.absence, "Le jeton de lecture du journal manque.");
});

test("relit la liste une minute après un échec, pas avant", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: 0 });
  let appels = 0;
  const lecteur = new LecteurDesDiffusions("jeton-du-journal", async () => {
    appels++;
    if (appels === 1) throw new Error("fetch failed");
    return { ok: true, json: async () => ({ diffusions: liste }) };
  });
  assert.equal((await lecteur.lire()).diffusions, null);
  t.mock.timers.tick(59000);
  assert.equal((await lecteur.lire()).diffusions, null);
  assert.equal(appels, 1);
  t.mock.timers.tick(2000);
  const relues = await lecteur.lire();
  assert.equal(appels, 2);
  assert.deepEqual(relues.diffusions.deployesAu("2026-11-18"), ["12"]);
});
