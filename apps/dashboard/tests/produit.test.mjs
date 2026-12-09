import assert from "node:assert/strict";
import { test } from "node:test";
import { jalonsProduit, produit } from "../server/journal/produit.mjs";

const date = "2026-11-18",
  at = Date.parse(`${date}T10:00:00Z`);
function evenement(sequence, type, props = {}) {
  return {
    sequence,
    type,
    occurred_at: new Date(at + sequence * 1000).toISOString(),
    ...props,
  };
}
function simulation(id, props = {}) {
  return {
    id,
    started: at,
    p1At: at + 1000,
    firstR2: null,
    milestones: {},
    events: [],
    ...props,
  };
}
function projeter(id, rows, opts = {}) {
  return produit(
    { available: true, period: { from: date, to: date }, rows },
    { block_id: id, ...opts },
    null,
    { references: { questions: [{ id: "Q1.1", label: "Mobilité" }] } },
  );
}
test("K09 rattache une seule fois les clics à leur exposition dans la cohorte P1", () => {
  const ex = { revision: "r1", screen: "R2", exposure_id: "ex-1" },
    click = { ...ex, activity_origin: "user" };
  const events = [
    evenement(2, "feedback_exposed", ex),
    evenement(3, "feedback_clicked", click),
    evenement(4, "feedback_clicked", click),
    evenement(5, "feedback_clicked", { ...click, screen: "R3" }),
    evenement(6, "feedback_exposed", { ...ex, exposure_id: "ex-2" }),
  ];
  const { data, quality } = projeter("K09", [
    simulation("un", { events }),
    simulation("hors", { events, p1At: at - 86400000 }),
  ]);
  assert.equal(quality.status, "complete");
  assert.deepEqual(
    data.rows.map((r) => r.metrics.map((m) => m.cell.value)),
    [
      [2, 1, 50],
      [0, 0, null],
    ],
  );
});
test("P07 compte les affichages sur la cohorte P0 et recalcule la base sur le jalon choisi", () => {
  const rows = [
    simulation("complet", {
      milestones: { P1_first: 1, P1_last: 1, P2_first: 1, P2_last: 1 },
      firstR2: at,
    }),
    simulation("stop", { milestones: { P1_first: 1, P1_last: 1 } }),
    simulation("entrée", { p1At: null }),
    simulation("hors", { started: at - 86400000 }),
  ];
  const { data } = projeter("P07", rows);
  assert.deepEqual(
    data.stages.map((s) => s.reached.value),
    [3, 2, 2, 1, 1, 1],
  );
  const { data: filtre } = projeter("P07", rows, {
    local_filters: { start_stage_id: "P1_last" },
  });
  assert.equal(filtre.baseline_stage_id, "P1_last");
  assert.deepEqual(
    filtre.stages.map((s) => s.from_baseline.value),
    [100, 50, 50, 50],
  );
  assert.equal(filtre.stages[1].loss_from_previous.value, 50);
  assert.equal(filtre.stages[2].loss_from_baseline.value, 0);
  assert.equal(filtre.stages[0].from_previous.status, "not_applicable");
  assert.equal(
    jalonsProduit.some((s) => s.block_id === "P07" && s.id === "P1_last"),
    true,
  );
});
test("P08 exclut le document et les affichages P3 de la révision invalidée", () => {
  const { old, fresh } = documents();
  const { data } = projeter("P08", [
    old,
    fresh,
    simulation("document-impossible", {
      currentR2: { revision: "r1", canComplete: false },
    }),
  ]);
  assert.deepEqual(
    data.stages.map((s) => s.reached.value),
    [2, 1, 1, 1],
  );
  assert.deepEqual(
    projeter("P08", [old, fresh], {
      local_filters: { start_stage_id: "P3_first" },
    }).data.stages.map((s) => s.from_baseline.value),
    [100, 100, 100],
  );
});
test("P09 dédoublonne les expositions, regroupe une visite composée, distingue les arrêts pré-intention", () => {
  const reached = visites();
  const early = simulation("avant", { p1At: null, status: "pre_intent_exit" });
  const { data, quality } = projeter("P09", [reached, early]);
  assert.equal(quality.status, "partial");
  assert.equal(data.summary[0].cell.value, 1);
  assert.deepEqual(
    data.rows.map((r) => r.metrics[0].cell.value),
    [2, 1, 1],
  );
  assert.equal(
    data.rows.every(
      (r) =>
        r.metrics[1].cell.status === "unavailable" &&
        r.metrics[2].cell.status === "unavailable",
    ),
    true,
  );
  const local = projeter("P09", [reached, early], {
    local_filters: { phase: "P1", top: 10 },
  }).data;
  assert.deepEqual(local.rows.map((r) => r.dimensions[0].label).sort(), [
    "Mobilité",
    "P1 · autonomie",
  ]);
  assert.deepEqual(local.summary, []);
});
test("compte une exposition au format opaque sur sa page, seule la visite n'est pas identifiée", () => {
  const opaque = evenement(1, "question_exposed", {
    screen: "P1",
    page_id: "autonomie",
    question_id: "Q1.1",
    exposure_id: "opaque",
  });
  const { data } = projeter("P09", [simulation("sim", { events: [opaque] })]);
  assert.deepEqual(
    data.rows.map((r) => r.dimensions[0].label),
    ["P0 · Choix du besoin", "P1 · autonomie"],
  );
  const page = data.rows.find(
    (r) => r.dimensions[0].label === "P1 · autonomie",
  );
  assert.equal(page.metrics[0].cell.value, 1);
});

function documents() {
  const old = simulation("nouveau-r2", {
    currentR2: { revision: "r2", canComplete: true },
    firstR3: at,
    currentR3: null,
    events: [
      evenement(1, "result_displayed", { revision: "r1" }),
      borneP3(2, "first"),
      borneP3(3, "last"),
      evenement(4, "result_invalidated", { revision: "r1" }),
      evenement(5, "result_displayed", { revision: "r2" }),
    ],
  });
  const fresh = simulation("complété", {
    currentR2: { revision: "r1", canComplete: true },
    currentR3: { revision: "r1" },
    events: [
      evenement(1, "result_displayed", { revision: "r1" }),
      borneP3(2, "first"),
      borneP3(3, "last"),
    ],
  });
  return { old, fresh };
}
function borneP3(seq, boundary) {
  return evenement(seq, "phase_boundary_displayed", { screen: "P3", boundary });
}

function visites() {
  const expose = (seq, visit, question) =>
    evenement(seq, "question_exposed", {
      screen: "P1",
      page_id: "autonomie",
      question_id: question,
      exposure_id: `${visit}:${question}`,
    });
  return simulation("sim", {
    events: [
      expose(1, "v1", "Q1.1"),
      expose(2, "v2", "Q1.1"),
      expose(3, "v3", "Q1.1"),
      expose(4, "v3", "Q1.2"),
      evenement(5, "question_validated", { screen: "P1", question_id: "Q1.1" }),
    ],
  });
}
