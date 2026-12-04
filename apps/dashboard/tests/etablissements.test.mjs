// Exerce les volumes sur la cohorte P0, le référentiel absent et la première action historique.
import assert from "node:assert/strict";
import { test } from "node:test";
import { etablissements } from "../server/journal/etablissements.mjs";

import { membresEtablissements } from "../server/journal/etablissements-series.mjs";

const asOf = "2026-01-05T00:00:00Z";
const period = { from: "2026-01-02", to: "2026-01-03" };
const t = Date.parse("2026-01-02T10:00:00Z");
function sim(id, est, service, props = {}) {
  const events = [
    {
      type: "simulation_started",
      establishment_id: est,
      service_id: service,
      sequence: 1,
    },
  ];
  return {
    id,
    started: t,
    p1At: t,
    firstR2: null,
    firstR3: null,
    currentR2: null,
    currentR3: null,
    events,
    ...props,
  };
}
const r2 = {
  firstR2: t + 100,
  currentR2: { revision: "r", canComplete: true },
};
const pdf = {
  ...r2,
  firstR3: t + 200,
  currentR3: { revision: "r", document: "d" },
};
function scenario() {
  const a = sim("a", "hopital-a", "service-x", pdf);
  a.events.push({
    type: "result_displayed",
    revision: "r",
    issue: "ISSUE_PMT",
  });
  const avis = {
    screen: "R2",
    revision: "r",
    exposure_id: "expo",
    activity_origin: "user",
  };
  for (const [i, type] of [
    "feedback_clicked",
    "feedback_exposed",
    "feedback_clicked",
    "feedback_clicked",
  ].entries())
    a.events.push({ ...avis, sequence: i + 2, type });
  const b = sim("b", "hopital-a", "service-y", {
    firstR2: t + 100,
    intent: "eligibilite_seule",
  });
  const c = sim("c", "hopital-b", null, {
    started: t + 86400000,
    closed: { reason: "explicit_end" },
    intent: "eligibilite_et_prescription",
  });
  const old = sim("d", "hors-periode", "s", { ...pdf, started: t - 86400000 });
  const cohort = { available: true, asOf, period, rows: [a, b, c, old] };
  return (block_id, q = {}, context = {}) =>
    etablissements(cohort, { block_id, ...q }, context);
}
const metric = (r, k) => r.metrics.find((x) => x.key === k).cell;
test("distingue les établissements connus et la base datée indisponible", () => {
  const read = scenario();
  assert.equal(metric(read("A01").data, "count").value, 2);
  assert.equal(metric(read("A01").data, "denominator").status, "unavailable");
  assert.equal(read("A03").data.metrics[0].cell.value, 1);
  assert.equal(metric(read("A04").data, "rate").value, 100);
  assert.equal(metric(read("A05").data, "average").value, 1.5);
  assert.equal(metric(read("A06").data, "average").value, 1);
  assert.equal(metric(read("A07").data, "average").value, 0.5);
  for (const id of ["A14", "A15"])
    assert.deepEqual(
      read(id).data.items.map((v) => v.count.value),
      [1, 1],
    );
});
test("regroupe les services, conserve les résultats invalidés et lie le clic à son exposition", () => {
  const read = scenario(),
    q = { local_filters: { group_by_service: false } };
  const a = read("A16", q);
  assert.ok(a.warnings.length);
  assert.equal(a.data.rows.length, 2);
  assert.equal(metric(a.data.rows[0], "favorable_rate").value, 50);
  assert.equal(metric(a.data.rows[0], "indisponible").value, 1);
  assert.equal(
    metric(a.data.rows[1], "favorable_rate").status,
    "not_calculable",
  );
  assert.equal(read("A08").data.rows.length, 3);
  assert.equal(metric(read("A11", q).data.rows[0], "cliques").value, 1);
  const a9 = read("A09", {
    local_filters: { group_by_service: false, intention: "eligibility" },
  });
  assert.equal(metric(a9.data.rows[0], "doc").value, 0);
  assert.equal(metric(a9.data.rows[0], "rate").status, "not_calculable");
});
test("conserve le tri et le périmètre des pages du tableau", () => {
  const read = scenario(),
    q = { page_size: 1, sort: [{ key: "service", direction: "desc" }] };
  const a = read("A08", q).data;
  assert.equal(a.row_count, 3);
  assert.ok(a.next_cursor);
  const b = read("A08", { ...q, cursor: a.next_cursor }).data;
  assert.notEqual(a.rows[0].row_id, b.rows[0].row_id);
  assert.throws(() => read("A16", { ...q, cursor: a.next_cursor }), /Curseur/);
});
test("recalcule le seuil et les uniques par intervalle puis sur toute la période", () => {
  const read = scenario();
  const id = "establishments_over_threshold_r2";
  const { data } = read("A12", {
    metric_ids: ["A01", id],
    grain: "day",
    measure: "count",
    local_filters: { threshold: 2 },
  });
  assert.deepEqual(
    data.series[1].points.map((p) => p.cell.value),
    [1, 0],
  );
  assert.deepEqual(data.series[1].points[0].establishment_ids, ["hopital-a"]);
  assert.equal(
    data.series[0].period_metrics.find((m) => m.key === "count").cell.value,
    2,
  );
  assert.deepEqual(
    data.summary.map((m) => m.cell.value),
    [2, 1],
  );
  assert.equal(
    read("A12", { metric_ids: ["A01"], measure: "percent" }).data.summary[0]
      .cell.status,
    "unavailable",
  );
});
function history() {
  const start = Date.parse("2025-12-31T23:00:00Z");
  const events = Array.from({ length: 72 }, (_, h) => {
    const at = new Date(start + h * 3600000).toISOString();
    return { type: "alive", occurred_at: at, received_at: at };
  });
  const starts = [
    ["x", "2026-01-01"],
    ["x", "2026-01-02"],
    ["y", "2026-01-02"],
    ["y", "2026-01-02"],
    ["y", "2026-01-03"],
  ];
  starts.forEach(([est, d], i) => {
    const at = `${d}T12:00:00Z`,
      id = `simulation-${i}`;
    events.push({
      type: "simulation_started",
      event_id: id,
      simulation_id: id,
      sequence: 1,
      screen: "P0",
      version: "10.2.2",
      model_version: "10.2.2",
      establishment_id: est,
      establishment_name: "Établissement témoin",
      activity_origin: "user",
      occurred_at: at,
      received_at: at,
    });
  });
  return { events, asOf };
}
test("la rétention exclut les établissements déjà présents avant la période", () => {
  const read = scenario(),
    source = history();
  assert.equal(read("A10").data, null);
  const { data } = read("A10", { grain: "day" }, { source });
  assert.equal(data.mode, "volume");
  assert.deepEqual(
    data.points.map((p) => [p.retention.value, p.repeat_actions.value]),
    [
      [100, 1],
      [100, 1],
    ],
  );
  source.events.splice(0, 4); // Le journal conserve un signal antérieur, puis une interruption survient.
  source.events.splice(10, 1);
  const partiel = read("A10", { grain: "day" }, { source });
  assert.equal(partiel.data.history_start, "2026-01-01");
  assert.deepEqual(partiel.data.points, data.points);
  assert.match(partiel.warnings.join(" "), /Couverture partielle/);
});

test("borne les semaines, mois et trimestres partiels sur les vraies dates ISO", () => {
  for (const grain of ["week", "month", "quarter"]) {
    const read = scenario();
    const points = read("A12", { grain, metric_ids: ["A01"] }).data.series[0]
      .points;
    assert.deepEqual(
      points.map((p) => [p.period_start, p.period_end]),
      [[period.from, period.to]],
    );
  }
  const points = scenario()("A12", { grain: "day" }).data.series[0].points;
  assert.deepEqual(
    points.map((p) => [p.period_start, p.period_end]),
    [
      [period.from, period.from],
      [period.to, period.to],
    ],
  );
});
test("pagine les membres du même intervalle et du même seuil", () => {
  const { cohort, q } = cohorteNombreuse();
  const point = etablissements(cohort, q).data.series[0].points[0];
  assert.equal(point.establishment_count, 53);
  assert.equal(point.establishment_ids.length, 50);
  assert.equal(point.members_complete, false);
  const scope = {
    ...q,
    period_start: point.period_start,
    period_end: point.period_end,
  };
  const page1 = membresEtablissements(cohort, scope),
    page2 = membresEtablissements(cohort, {
      ...scope,
      cursor: page1.next_cursor,
    });
  assert.equal(page1.total, 53);
  assert.deepEqual(
    page1.establishments.map((e) => e.id),
    point.establishment_ids,
  );
  assert.deepEqual(
    page2.establishments.map((e) => e.id),
    ["etab-50", "etab-51", "etab-52"],
  );
  assert.equal(page2.next_cursor, null);
  mauvaisCurseurs(cohort, scope, page1.next_cursor);
});
test("limite la rétention aux services identifiés par la barre globale", () => {
  const source = history();
  for (const e of source.events.filter((e) => e.establishment_id))
    e.service_id = e.establishment_id === "x" ? "x-svc" : "y-svc";
  const read = scenario(),
    q = { grain: "week" };
  assert.equal(
    read("A10", q, { source, filters: { service_ids: ["x-svc"] } }).data.points
      .length,
    0,
  );
  assert.equal(
    read("A10", q, { source, filters: { service_ids: ["y-svc"] } }).data
      .points[0].repeat_actions.value,
    2,
  );
});

function mauvaisCurseurs(cohort, scope, cursor) {
  assert.equal(
    membresEtablissements(cohort, { ...scope, period_end: period.from }),
    null,
  );
  assert.equal(
    membresEtablissements(cohort, {
      ...scope,
      local_filters: { threshold: 2 },
      cursor,
    }),
    null,
  );
}
function cohorteNombreuse() {
  const rows = Array.from({ length: 53 }, (_, i) =>
    sim(`s-${i}`, `etab-${String(i).padStart(2, "0")}`, "service", r2),
  );
  const cohort = { available: true, period, asOf, rows },
    q = {
      snapshot_id: "s1",
      block_id: "A12",
      grain: "week",
      metric_id: "establishments_over_threshold_r2",
      local_filters: { threshold: 1 },
    };
  return { cohort, q };
}
