import assert from "node:assert/strict";
import { test } from "node:test";
import { construire } from "../server/journal/cohorte.mjs";
import { Diffusions } from "../server/journal/diffusions.mjs";
import { etablissements } from "../server/journal/etablissements.mjs";
import { membresEtablissements } from "../server/journal/etablissements-series.mjs";
import { indicateurs } from "../server/journal/indicateurs.mjs";

const metric = (r, k) => r.metrics.find((x) => x.key === k).cell;

function evenement(id, sequence, type, jour, minutes, donnees) {
  const at = new Date(
    Date.parse(`${jour}T10:00:00Z`) + minutes * 60000,
  ).toISOString();
  return {
    event_id: `${id}-${sequence}`,
    simulation_id: id,
    sequence,
    type,
    version: "10.2.3",
    model_version: "10.2.3",
    activity_origin: "user",
    occurred_at: at,
    received_at: at,
    ...donnees,
  };
}

function simulation(id, etablissement, jour, issue = null) {
  const debut = [
    evenement(id, 1, "simulation_started", jour, 0, {
      establishment_id: etablissement,
    }),
    evenement(id, 2, "phase_entered", jour, 1, { screen: "P1" }),
  ];
  if (!issue) return debut;
  return [
    ...debut,
    evenement(id, 3, "result_displayed", jour, 2, {
      revision: `${id}-r`,
      can_complete: false,
      issue,
      support: "AUCUN",
      transport_composition: "not_applicable",
    }),
  ];
}

function sourceDuCasChiffre() {
  const events = [
    ...simulation("hopital-a-1", "hopital-a", "2026-11-18"),
    ...simulation("liberal-1", "11", "2026-11-18", "ISSUE_NON_ELIGIBLE"),
    ...simulation("assurance-maladie-1", "11", "2026-11-18"),
    ...simulation("autre-1", "11", "2026-11-18"),
  ];
  return { events, asOf: "2026-11-18T12:00:00Z" };
}

function cohorteDuCasChiffre(filters = {}) {
  return construire(
    sourceDuCasChiffre(),
    { from: "2026-11-18", to: "2026-11-18" },
    filters,
  );
}

function diffusionsDu18() {
  return new Diffusions([
    { establishment_id: "hopital-a", date: "2026-11-18" },
    { establishment_id: "hopital-b", date: "2026-11-18" },
  ]);
}

function parcoursFictif(id, etablissement, date) {
  const at = Date.parse(`${date}T10:00:00Z`);
  return {
    id,
    started: at,
    p1At: at,
    firstR2: null,
    firstR3: null,
    currentR2: null,
    currentR3: null,
    events: [
      {
        type: "simulation_started",
        establishment_id: etablissement,
        service_id: null,
        sequence: 1,
      },
    ],
  };
}

function cohorteFictive(rows, period) {
  return { available: true, asOf: `${period.to}T23:00:00Z`, period, rows };
}

test("écarte le parent technique des indicateurs établissements", () => {
  const cohorte = cohorteDuCasChiffre();
  const read = (block_id) => etablissements(cohorte, { block_id });
  assert.equal(indicateurs(cohorte).values.S01.metrics[0].cell.value, 4);
  assert.equal(read("A08").data.rows.length, 1);
  assert.equal(metric(read("A01").data, "count").value, 1);
  assert.equal(metric(read("A05").data, "denominator").value, 1);
  assert.equal(metric(read("A13").data, "count").value, 0);
});

test("écarte le parent technique de la rétention des établissements", () => {
  const { data } = etablissements(
    cohorteDuCasChiffre(),
    { block_id: "A10", grain: "day" },
    { source: sourceDuCasChiffre(), filters: {} },
  );
  assert.equal(data.summary[0].cell.value, 1);
  assert.equal(data.points[0].returned_establishments.value, 1);
});

test("restreint la base d’adoption aux établissements filtrés", () => {
  const filters = { establishment_ids: ["hopital-a"] };
  const deployes = Array.from({ length: 16 }, (_, i) => ({
    establishment_id: `hopital-${i + 1}`,
    date: "2026-11-18",
  }));
  const diffusions = new Diffusions([
    { establishment_id: "hopital-a", date: "2026-11-18" },
    ...deployes,
  ]).dansLaSelection(filters);
  const { data } = etablissements(
    cohorteDuCasChiffre(filters),
    { block_id: "A01" },
    { diffusions },
  );
  assert.equal(metric(data, "count").value, 1);
  assert.equal(metric(data, "denominator").value, 1);
  assert.equal(metric(data, "rate").value, 100);
});

test("compte l’adoption sur les établissements déployés de la période", () => {
  const cohorte = cohorteDuCasChiffre();
  const diffusions = diffusionsDu18();
  const a01 = etablissements(cohorte, { block_id: "A01" }, { diffusions });
  assert.deepEqual(a01.warnings, []);
  assert.equal(metric(a01.data, "count").value, 1);
  assert.equal(metric(a01.data, "denominator").value, 2);
  assert.equal(metric(a01.data, "rate").value, 50);
  for (const id of ["A02", "A03"]) {
    const { data, warnings } = etablissements(
      cohorte,
      { block_id: id },
      { diffusions },
    );
    assert.deepEqual(warnings, []);
    assert.equal(metric(data, "count").value, 0);
    assert.equal(metric(data, "denominator").value, 2);
    assert.equal(metric(data, "rate").value, 0);
  }
});

test("laisse le nombre observé et la base indisponible sans liste", () => {
  const cohorte = cohorteFictive(
    [
      parcoursFictif("a", "hopital-a", "2026-11-18"),
      parcoursFictif("b", "hopital-b", "2026-11-18"),
    ],
    { from: "2026-11-18", to: "2026-11-18" },
  );
  const { data, warnings } = etablissements(cohorte, { block_id: "A01" });
  assert.equal(metric(data, "count").value, 2);
  assert.equal(metric(data, "denominator").status, "unavailable");
  assert.equal(metric(data, "rate").status, "unavailable");
  assert.equal(warnings.length, 1);
});

test("ignore l’entrée en P0 antérieure à la diffusion", () => {
  const cohorte = cohorteFictive(
    [parcoursFictif("avant", "hopital-a", "2026-11-17")],
    { from: "2026-11-15", to: "2026-11-20" },
  );
  const diffusions = new Diffusions([
    { establishment_id: "hopital-a", date: "2026-11-18" },
  ]);
  const { data } = etablissements(cohorte, { block_id: "A01" }, { diffusions });
  assert.equal(metric(data, "count").value, 0);
  assert.equal(metric(data, "denominator").value, 1);
  assert.equal(metric(data, "rate").value, 0);
});

test("ne compte qu’à partir du jour de diffusion de l’établissement", () => {
  const cohorte = cohorteFictive(
    [
      parcoursFictif("novembre", "hopital-c", "2026-11-20"),
      parcoursFictif("decembre", "hopital-c", "2026-12-02"),
    ],
    { from: "2026-11-15", to: "2026-12-05" },
  );
  const diffusions = new Diffusions([
    { establishment_id: "hopital-c", date: "2026-12-01" },
  ]);
  const { data } = etablissements(cohorte, { block_id: "A01" }, { diffusions });
  assert.equal(metric(data, "count").value, 1);
  assert.equal(metric(data, "denominator").value, 1);
  assert.equal(metric(data, "rate").value, 100);
});

test("n’invente pas de part quand aucune diffusion n’est dans la période", () => {
  const cohorte = cohorteFictive(
    [parcoursFictif("novembre", "hopital-c", "2026-11-20")],
    { from: "2026-11-15", to: "2026-11-30" },
  );
  const diffusions = new Diffusions([
    { establishment_id: "hopital-c", date: "2026-12-01" },
  ]);
  const { data } = etablissements(cohorte, { block_id: "A01" }, { diffusions });
  assert.equal(metric(data, "count").value, 0);
  assert.equal(metric(data, "denominator").value, 0);
  assert.equal(metric(data, "rate").status, "not_calculable");
});

function cohorteTroisJours() {
  return cohorteFictive(
    [
      parcoursFictif("a-17", "hopital-a", "2026-11-17"),
      parcoursFictif("a-18", "hopital-a", "2026-11-18"),
      parcoursFictif("a-19", "hopital-a", "2026-11-19"),
    ],
    { from: "2026-11-17", to: "2026-11-19" },
  );
}

test("recalcule l’adoption à chaque intervalle de la série", () => {
  const cohorte = cohorteTroisJours();
  const { data } = etablissements(
    cohorte,
    { block_id: "A12", grain: "day", metric_ids: ["A01"], measure: "count" },
    { diffusions: diffusionsDu18() },
  );
  const points = data.series[0].points;
  assert.deepEqual(
    points.map((p) => p.cell.value),
    [0, 1, 1],
  );
  assert.deepEqual(
    points.map((p) => p.establishment_count),
    [0, 1, 1],
  );
  assert.deepEqual(points[1].establishment_ids, ["hopital-a"]);
});

test("donne la part de chaque intervalle sur la base déployée", () => {
  const { data, warnings } = etablissements(
    cohorteTroisJours(),
    { block_id: "A12", grain: "day", metric_ids: ["A01"], measure: "percent" },
    { diffusions: diffusionsDu18() },
  );
  const points = data.series[0].points;
  assert.deepEqual(
    points.map((p) => p.cell.status),
    ["not_calculable", "available", "available"],
  );
  assert.equal(points[1].cell.value, 50);
  assert.deepEqual(warnings, []);
});

test("donne les membres du numérateur d’adoption d’un intervalle", () => {
  const cohorte = cohorteFictive(
    [parcoursFictif("a-17", "hopital-a", "2026-11-17")],
    { from: "2026-11-17", to: "2026-11-19" },
  );
  const q = {
    snapshot_id: "s1",
    block_id: "A12",
    grain: "day",
    metric_id: "A01",
    period_start: "2026-11-17",
    period_end: "2026-11-17",
  };
  const diffusions = new Diffusions([
    { establishment_id: "hopital-a", date: "2026-11-18" },
  ]);
  assert.deepEqual(
    membresEtablissements(cohorte, q, {}, diffusions).establishments,
    [],
  );
  assert.deepEqual(
    membresEtablissements(cohorte, q).establishments.map((e) => e.id),
    ["hopital-a"],
  );
});
