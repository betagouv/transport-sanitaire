// Exerce les agrégats sur les parcours fictifs de la recette du dossier d’intégration.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { construire } from "../server/journal/cohorte.mjs";
import {
  evolution,
  masquerIntervallesExclus,
} from "../server/journal/evolution.mjs";
import { indicateurs } from "../server/journal/indicateurs.mjs";

const asOf = "2026-11-18T12:00:00Z";
const period = { from: "2026-11-18", to: "2026-11-18" };
async function donnees() {
  const raw = await readFile(
    new URL("./temoins/parcours.ndjson", import.meta.url),
    "utf8",
  );
  const parcours = raw
    .trim()
    .split("\n")
    .map((line) => {
      const e = JSON.parse(line);
      return {
        ...e,
        is_test: false,
        model_version: "10.2.3",
        received_at: e.occurred_at,
      };
    });
  const alive = Array.from({ length: 14 }, (_, i) => {
    const at = new Date(
      Date.parse("2026-11-17T23:00:00Z") + 3600000 * i,
    ).toISOString();
    return { type: "alive", occurred_at: at, received_at: at };
  });
  return [...alive, ...parcours];
}
test("rattache les fiches et les documents à la révision retenue", async () => {
  const events = await donnees();
  const c = construire({ events, asOf }, period, {});
  assert.equal(c.available, true);
  const { values, abandon } = indicateurs(c);
  assert.deepEqual(
    values.S08.metrics.map((m) => m.cell.value),
    [1, 7, 100 / 7],
  );
  assert.deepEqual(
    values.ID11.metrics.map((m) => m.cell.value),
    [2, 4, 50],
  );
  assert.deepEqual(
    values.S05.metrics.map((m) => m.cell.value),
    [1, 2, 50],
  );
  assert.equal(abandon.afterResultInvalidation.value, 1);
  assert.equal(values.P02.metrics[0].cell.value, 6);
  assert.equal(values.S01.metrics[0].cell.value, 7);
});
test("signale une heure sans collecte et conserve un zéro observé", async () => {
  const events = await donnees();
  const partielle = construire({ events: events.slice(1), asOf }, period, {});
  assert.equal(partielle.available, true);
  assert.match(partielle.note, /Couverture partielle.*18 novembre 2026/);
  assert.deepEqual(
    indicateurs(partielle),
    indicateurs(construire({ events, asOf }, period, {})),
  );
  const sansObservation = construire(
    { events: events.slice(1), asOf },
    period,
    { establishment_ids: ["absent"] },
  );
  assert.equal(sansObservation.available, false);
  assert.match(sansObservation.reason, /Aucune donnée observable/);
  const heureEnCours = events.filter(
    (e) => e.type !== "alive" || e.occurred_at !== "2026-11-18T12:00:00.000Z",
  );
  assert.equal(
    construire({ events: heureEnCours, asOf }, period, {}).note,
    null,
  );
  const c = construire(
    { events: events.filter((e) => e.type === "alive"), asOf },
    period,
    {},
  );
  assert.equal(indicateurs(c).values.S01.metrics[0].cell.value, 0);
  assert.equal(
    indicateurs(c).values.S02.metrics[2].cell.status,
    "not_calculable",
  );
});

test("compare les modes R2 et R3 et garde les totaux de période", async () => {
  const c = construire({ events: await donnees(), asOf }, period, {});
  const { values } = indicateurs(c);
  const stack = values.V07;
  const total = (items) =>
    items.reduce((count, item) => count + item.count.value, 0);
  assert.ok(total(stack.eligibility_items) > total(stack.items));
  assert.equal(
    total(stack.eligibility_items),
    values.V01.metrics[1].cell.value,
  );
  const cap = { metric_ids: ["S02"], grains: ["day"], measures: ["count"] };
  const serie = evolution(c, { metric_ids: ["S02"] }, cap, values).series[0];
  assert.deepEqual(serie.period_metrics, values.S02.metrics);
});

test("restitue les sept simulations sur la courbe journalière et la semaine partielle", async () => {
  const c = construire({ events: await donnees(), asOf }, period, {});
  const cap = {
    metric_ids: ["S01"],
    grains: ["day", "week"],
    measures: ["count"],
  };
  for (const grain of cap.grains) {
    const courbe = evolution(c, { grain, metric_ids: ["S01"] }, cap);
    assert.deepEqual(courbe.series[0].points, [
      {
        period_start: period.from,
        cell: { status: "available", value: 7, unit: "count" },
        interval_metrics: indicateurs(c).values.S01.metrics,
      },
    ]);
  }
});

test("exclut un parcours incomplet une seule fois sans masquer les mesures qualifiées", async () => {
  const events = await donnees();
  const original = construire({ events, asOf }, period, {});
  const source = events.filter((e) => e.simulation_id === original.rows[0].id);
  const lacune = source
    .filter((e) => e.sequence !== 2)
    .map((e) => ({ ...e, simulation_id: "temoin-incomplet" }));
  const mixte = construire(
    { events: [...events, ...lacune], asOf },
    period,
    {},
  );
  assert.equal(mixte.note, "1 parcours incomplet exclu sur la sélection.");
  assert.deepEqual(indicateurs(mixte), indicateurs(original));
  assert.equal(mixte.joursSansParcoursExploitable.size, 0);
  const sansTemoin = construire(
    { events: [...events.filter((e) => e.type === "alive"), ...lacune], asOf },
    period,
    {},
  );
  assert.equal(sansTemoin.available, false);
  assert.match(sansTemoin.reason, /Aucun parcours exploitable/);
});

async function journalAvecTroisIncomplets() {
  const events = await donnees();
  const depart = events.find((e) => e.type === "simulation_started");
  const incomplet = (id, quand, service_id) => ({
    ...depart,
    simulation_id: id,
    service_id,
    sequence: 3,
    received_at: quand,
    occurred_at: quand,
  });
  const a = incomplet("a", "2026-11-18T09:00:00Z", "S1");
  const b = incomplet("b", "2026-11-18T11:00:00Z", "S2");
  const c = incomplet("c", "2026-11-16T08:00:00Z", "S3");
  return {
    asOf,
    events: events.concat(
      a,
      a,
      b,
      c,
      { ...a, simulation_id: "test", is_test: true },
      {
        ...a,
        simulation_id: "recu-plus-tard",
        received_at: "2026-11-19T10:00:00Z",
      },
    ),
  };
}

test("compte les parcours incomplets du journal avant les filtres du bandeau", async () => {
  const source = await journalAvecTroisIncomplets();
  const lesTrois = "3 parcours incomplets exclus sur l’ensemble du journal.";
  const tous = construire(source, period, {});
  assert.equal(tous.noteBandeau, lesTrois);
  assert.equal(tous.note, "2 parcours incomplets exclus sur la sélection.");
  assert.equal(indicateurs(tous).values.S01.metrics[0].cell.value, 7);
  const seul = construire(source, period, { service_ids: ["S1"] });
  assert.equal(seul.noteBandeau, lesTrois);
  assert.equal(seul.note, "1 parcours incomplet exclu sur la sélection.");
  assert.match(seul.reason, /Aucun parcours exploitable/);
  const autre = construire(source, period, { service_ids: ["absent"] });
  assert.equal(autre.noteBandeau, lesTrois);
  assert.equal(autre.note, null);
  assert.equal(indicateurs(autre).values.S01.metrics[0].cell.value, 0);
});

test("distingue sur la courbe un jour exclu, un zéro couvert et les simulations exploitables", async () => {
  const events = await donnees();
  const depart = events.find((e) => e.type === "simulation_started");
  const avantHier = "2026-11-16T08:00:00Z";
  const exclu = {
    ...depart,
    sequence: 3,
    occurred_at: avantHier,
    received_at: avantHier,
  };
  const source = events.concat({
    ...exclu,
    simulation_id: "incomplet-seul-ce-jour",
  });
  for (let i = 0; i < 48; i++) {
    const at = new Date(
      Date.parse("2026-11-15T23:00:00Z") + i * 3600000,
    ).toISOString();
    source.push({ type: "alive", occurred_at: at, received_at: at });
  }
  const plage = { from: "2026-11-16", to: period.to };
  const cohorte = construire({ events: source, asOf }, plage, {});
  const cap = { metric_ids: ["S01"], grains: ["day"], measures: ["count"] };
  const data = evolution(cohorte, { metric_ids: ["S01"] }, cap);
  const points = masquerIntervallesExclus(data, cohorte).series[0].points;
  assert.deepEqual(
    points.map((p) => [p.cell.status, p.cell.value]),
    [
      ["unavailable", null],
      ["available", 0],
      ["available", 7],
    ],
  );
});

test("ne trace pas un zéro sur une journée ou une semaine sans base observable", async () => {
  const events = await donnees();
  const plage = { from: "2026-11-14", to: period.to };
  // Dimanche et mardi sont entièrement couverts, samedi et lundi n’ont aucune observation.
  for (const debut of ["2026-11-14T23:00:00Z", "2026-11-16T23:00:00Z"]) {
    for (let i = 0; i < 24; i++) {
      const t = new Date(Date.parse(debut) + 3600000 * i).toISOString();
      events.push({ type: "alive", occurred_at: t, received_at: t });
    }
  }
  const cohorte = construire({ events, asOf }, plage, {});
  const cap = {
    metric_ids: ["S01"],
    grains: ["day", "week"],
    measures: ["count"],
  };
  function nombres(grain) {
    const data = evolution(cohorte, { grain, metric_ids: ["S01"] }, cap);
    return masquerIntervallesExclus(data, cohorte, grain).series[0].points.map(
      (p) => p.cell.value,
    );
  }
  assert.deepEqual(nombres("day"), [null, 0, null, 0, 7]);
  assert.deepEqual(nombres("week"), [null, 7]);
  assert.deepEqual(
    indicateurs(cohorte).values.S01.metrics,
    indicateurs(construire({ events, asOf }, period, {})).values.S01.metrics,
  );
});

test("distingue deux services de même identifiant dans des établissements différents", async () => {
  const evenements = await donnees();
  const parcours = evenements.find(
    (e) => e.type === "simulation_started",
  ).simulation_id;
  const groupe = evenements.filter((e) => e.simulation_id === parcours);
  const groupes = ["étab-A", "étab-B"].flatMap((id) =>
    groupe.map((e) => ({
      ...e,
      simulation_id: id,
      event_id: id + e.event_id,
      ...(e.type === "simulation_started" && { establishment_id: id }),
      ...(e.type === "simulation_started" && { service_id: "commun" }),
    })),
  );
  const events = evenements.filter((e) => e.type === "alive").concat(groupes);
  const lignes = (filters) =>
    construire({ events, asOf }, period, filters).rows.map((r) => r.id);
  const choix = (id) => JSON.stringify([id, "commun"]);
  assert.deepEqual(lignes({ service_keys: [choix("étab-B")] }), ["étab-B"]);
  assert.deepEqual(
    lignes({ service_keys: [choix("étab-A"), choix("étab-B")] }),
    ["étab-A", "étab-B"],
  );
  assert.deepEqual(
    lignes({ establishment_ids: ["étab-A"], service_keys: [choix("étab-B")] }),
    [],
  );
  assert.deepEqual(lignes({ service_ids: ["commun"] }), ["étab-A", "étab-B"]);
});
