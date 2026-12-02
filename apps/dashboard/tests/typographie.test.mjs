// Vérifie la couverture de taille du PDF sur des versions fictives imprimées.
import assert from "node:assert/strict";
import { test } from "node:test";
import { typographie } from "../server/journal/typographie.mjs";

const date = "2026-11-18";
const a = `${date}T12:00:00Z`;
const resultat = {
  type: "result_displayed",
  revision: "r1",
  can_complete: true,
};
const document = {
  type: "document_displayed",
  revision: "r1",
  document_revision: "dr1",
  document_id: "doc",
  screen: "R3",
  support: "S3138g",
};
const exposition = {
  ...document,
  type: "button_exposed",
  button_id: "document_print",
  artifact_id: "doc",
  exposure_id: "ex",
};
const clic = { ...exposition, type: "button_clicked", activity_origin: "user" };
const invalidation = {
  type: "document_invalidated",
  revision: "r1",
  document_revision: "dr2",
};

function mesures(tailles, manquants = [], support = "S3138g") {
  const field_measurements = tailles.map(([nom, font_size_pt]) => ({
    field_id: `${support}.${nom}`,
    font_size_pt,
  }));
  return {
    ...document,
    support,
    type: "document_typography_measured",
    expected_field_ids: [
      ...field_measurements.map((m) => m.field_id),
      ...manquants.map((n) => `${support}.${n}`),
    ],
    field_measurements,
  };
}

function sim(...events) {
  return {
    p1At: Date.parse(a),
    events: events
      .map((e, i) => ({ ...e, occurred_at: a, sequence: i + 1 }))
      .reverse(),
  };
}

function projeter(block_id, rows, local_filters = {}, sort) {
  return typographie(
    { available: true, period: { from: date, to: date }, rows },
    { block_id, local_filters, sort },
  );
}

test("classe une version demandée une seule fois après une mesure, même après invalidation", () => {
  const m = mesures([
    ["organisme", 9],
    ["nombre", 8],
  ]);
  const suite = [resultat, document, m, exposition, clic];
  const rows = [
    sim(...suite, clic, invalidation),
    sim(resultat, document, m, clic),
    sim(resultat, document, m, exposition, invalidation, clic),
    sim(resultat, document, m, { ...clic, type: "document_print_requested" }),
  ];
  const { data, warnings } = projeter("K10", rows);
  assert.deepEqual(warnings, []);
  assert.deepEqual(
    data.items.map((i) => i.count.value),
    [0, 1, 0, 0],
  );
  assert.equal(data.items[1].share.value, 100);
  assert.deepEqual(
    data.summary.map((i) => i.cell.value),
    [1, 1, 2, 2, 0, 0],
  );
});

test("distingue mesure tardive dans la chronologie, version vide et couverture partielle", () => {
  const m = mesures([["nombre", 6.5]], ["organisme"]);
  const r = (mesure) => sim(resultat, document, mesure, exposition, clic);
  const rows = [
    r(m),
    r(mesures([])),
    sim(resultat, document, exposition, clic, m),
  ];
  const k10 = projeter("K10", rows);
  assert.deepEqual(
    k10.data.summary.map((s) => s.cell.value),
    [3, 0, 2, 1, 1, 1],
  );
  assert.ok(k10.warnings.length);
  assert.ok(k10.data.items.every((i) => i.share.value === null));
  const k11 = projeter("K11", rows, {
    font_size_class: "lt_7",
    document_ids: ["S3138g"],
  });
  assert.equal(k11.data.rows.length, 1);
  assert.deepEqual(
    k11.data.rows[0].metrics.map((m) => m.cell.value),
    [6.5, 1],
  );
  assert.equal(
    projeter("K11", rows, { document_ids: ["S3141"] }).data.row_count,
    0,
  );
  assert.equal(
    projeter("K11", rows, { font_size_class: "gte_7_lt_8" }).data.row_count,
    0,
  );
});

test("trie les tailles numériques et applique les quatre seuils sans recouvrement", () => {
  const rows = [11, 8.5, 7, 6.99].map((pt) =>
    sim(resultat, document, mesures([["nombre", pt]]), exposition, clic),
  );
  const { data } = projeter("K10", rows);
  assert.deepEqual(
    data.items.map((i) => i.count.value),
    [1, 1, 1, 1],
  );
  const k11 = projeter("K11", rows, {}, [
    { key: "font_size_pt", direction: "asc" },
  ]);
  assert.deepEqual(
    k11.data.rows.map((r) => r.metrics[0].cell.value),
    [6.99, 7, 8.5, 11],
  );
});
