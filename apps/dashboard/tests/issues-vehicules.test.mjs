import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { reduceLifecycle } from "../server/journal/cycle.mjs";
import {
  projectionIssuesVehicules,
  referencesIssuesVehicules,
} from "../server/journal/issues-vehicules.mjs";

const asOf = "2026-11-20T12:00:00Z";
const period = { from: "2026-11-18", to: "2026-11-19" };
const motif = "MOTIF_QUALIFIE",
  htnm = "CNAM_HTNM_HORS_MATERNITE";
const pmt = "ISSUE_PMT",
  dap = "ISSUE_DAP_SANS_URGENCE",
  nonEligible = "ISSUE_NON_ELIGIBLE";
function ligne(date, issue, mode, reasons, support = "S3138g", docMode = null) {
  const decision = {
    type: "result_displayed",
    revision: "r2",
    issue,
    support,
    mode,
    reason_codes: reasons,
    transport_composition:
      support === "AUCUN" ? "not_applicable" : "terrestrial_only",
  };
  const doc = {
    type: "document_displayed",
    revision: "r2",
    document_id: "courant",
    document_revision: "d2",
    support,
    mode: docMode,
    transport_composition: "terrestrial_only",
  };
  const events = [
    { ...decision, revision: "ancienne", mode: "TPMR" },
    decision,
    { ...doc, document_revision: "d1", mode: "TPMR" },
  ];
  if (docMode) events.push(doc);
  return {
    p1At: Date.parse(`${date}T10:00:00Z`),
    events,
    currentR2: { revision: "r2" },
    currentR3: docMode
      ? { revision: "r2", document: "courant", documentRevision: "d2" }
      : null,
  };
}
function cas() {
  return [
    ligne(
      period.from,
      pmt,
      "AMBULANCE",
      [motif, motif, htnm],
      "S3138g",
      "TPMR",
    ),
    ligne(period.from, nonEligible, null, ["AUCUN_MOTIF_TRANSPORT"], "AUCUN"),
    ligne(period.to, pmt, "TAP", [], "S3138g", "TRANSPORT_COMMUN"),
    ligne(period.to, dap, "TPMR", [motif], "S3139h", "AMBULANCE"),
  ];
}
function calcul(block_id, rows, local_filters = {}, query = {}) {
  return projectionIssuesVehicules(
    { rows, period, asOf, data: rows.flatMap((r) => r.events) },
    { local_filters, ...query },
    { block_id },
  );
}
function cell(projection, group, item, key = "share") {
  const row = projection.data.rows.find(
    (r) => r.row_id === JSON.stringify([group, item]),
  );
  return row.metrics.find((m) => m.key === key).cell;
}
test("les motifs filtrent les lignes, une simulation compte au plus une fois par couple", () => {
  const rows = cas();
  const result = calcul("ID07", rows, { reason_ids: [motif] });
  assert.equal(cell(result, pmt, motif, "count").value, 1);
  assert.equal(cell(result, pmt, motif).value, 25);
  const filtered = calcul("ID07", rows, {
    issue_ids: [pmt],
    reason_ids: [motif, htnm],
  });
  assert.equal(cell(filtered, pmt, motif).value, 50);
  assert.equal(cell(filtered, pmt, htnm).value, 50);
  assert.equal(filtered.quality.status, "complete");
  assert.equal(filtered.data.rows.length, 2);
});
test("compte les seuls motifs observés même si un autre R2 ne renseigne pas ses motifs", () => {
  const rows = cas();
  rows[0].events[1].reason_codes = undefined;
  const result = calcul("ID07", rows, { reason_ids: [motif] });
  assert.equal(result.quality.status, "partial");
  assert.equal(cell(result, pmt, motif).value, 0);
  assert.match(result.quality.warnings.join(" "), /motifs observés/);
  const mixte = calcul(
    "ID08",
    rows,
    {},
    { metric_ids: ["presented_reason"], measure: "count", grain: "day" },
  );
  assert.deepEqual(
    mixte.data.series[0].points.map((p) => p.cell.value),
    [0, 1],
  );
  assert.equal(cell(result, dap, motif).value, 25);
  const empty = calcul("ID07", rows.slice(2, 3), {
    issue_ids: [pmt],
    reason_ids: [motif],
  });
  assert.equal(cell(empty, pmt, motif).value, 0);
});
test("les points ID08 et le récapitulatif recalculent leurs bases par intervalle", () => {
  const result = calcul(
    "ID08",
    cas(),
    { issue_ids: [pmt, dap], reason_ids: [motif] },
    { metric_ids: ["presented_reason"], measure: "percent", grain: "day" },
  );
  const id = JSON.stringify([pmt, motif]);
  const s = result.data.series.find((x) => x.id === id);
  assert.deepEqual(
    s.points.map((p) => p.cell.value),
    [100, 0],
  );
  assert.equal(
    result.data.summary.find((x) => x.key === id).cell.value,
    100 / 3,
  );
});
test("l’issue et le document ont leurs bases propres et des modes issus de leurs artefacts", () => {
  const rows = cas();
  const v8 = calcul("V08", rows, { issue_ids: [pmt, dap, nonEligible] });
  const v9 = calcul("V09", rows, { document_ids: ["S3138g"] });
  assert.equal(cell(v8, pmt, "Ambulance").value, 50);
  assert.equal(cell(v8, dap, "TPMR").value, 100);
  assert.equal(cell(v8, nonEligible, "Ambulance").status, "not_applicable");
  assert.equal(cell(v9, "S3138g", "TPMR").value, 50);
  assert.equal(cell(v9, "S3138g", "Ambulance").value, 0);
  assert.equal(cell(v9, "S3138g", "Trajet mixte").status, "not_applicable");
  assert.equal(cell(v8, dap, "Trajet mixte").value, 0);
  const sansDoc = calcul("V09", rows, { document_ids: ["S3141"] });
  assert.equal(cell(sansDoc, "S3141", "Ambulance", "count").value, 0);
  assert.equal(cell(sansDoc, "S3141", "Ambulance").status, "not_calculable");
});
test("l’évolution des véhicules garde ses sources R2 favorable et R3 affiché distinctes", () => {
  const rows = cas();
  const r2 = calcul("V10", rows, {}, { measure: "percent", grain: "day" });
  const r3 = calcul(
    "V10",
    rows,
    { transport_source: "R3" },
    { measure: "percent", grain: "week" },
  );
  const v = r2.data.series.find((s) => s.id === "Ambulance");
  assert.deepEqual(
    v.points.map((p) => p.cell.value),
    [100, 0],
  );
  assert.equal(
    r2.data.summary.find((s) => s.key === "Ambulance").cell.value,
    100 / 3,
  );
  assert.equal(
    r3.data.series.find((s) => s.id === "Ambulance").points[0].cell.value,
    100 / 3,
  );
  assert.equal(
    r3.data.series.find((s) => s.id === "VP/TC").points[0].cell.value,
    100 / 3,
  );
});
test("les séries des fiches conservent les bases ID09–11 même si les motifs sont filtrés", async () => {
  const payload = await readFile(
    new URL("./temoins/parcours.ndjson", import.meta.url),
    "utf8",
  );
  const data = payload
    .trim()
    .split("\n")
    .map((line) => ({ ...JSON.parse(line), is_test: false }));
  const groups = Map.groupBy(data, (e) => e.simulation_id);
  const rows = reduceLifecycle(data, { now: asOf }).rows.map((r) => ({
    ...r,
    events: groups.get(r.id),
  }));
  const r = calcul(
    "ID08",
    rows,
    { issue_ids: [nonEligible], reason_ids: [motif] },
    { metric_ids: ["ID11"], measure: "percent" },
  );
  assert.equal(r.quality.status, "complete");
  assert.equal(r.data.summary[0].cell.value, 50);
  assert.equal(r.data.summary[0].cell.numerator, 2);
  assert.equal(r.data.summary[0].cell.denominator, 4);
  verifierLegendeFiches(r);
  assert.match(
    r.data.series[0].label,
    /Éligibilité et Non-éligibilité · Impression ou téléchargement demandé/,
  );
});
test("le catalogue ignore les tests et conserve les couples observés hors sélection", () => {
  const events = [
    { type: "result_displayed", issue: pmt, reason_codes: ["MOTIF_OBSERVE"] },
    {
      type: "result_displayed",
      issue: dap,
      reason_codes: ["MOTIF_TEST"],
      is_test: true,
    },
  ];
  const ref = referencesIssuesVehicules(events);
  assert.ok(ref.reasons.some((d) => d.id === "MOTIF_OBSERVE"));
  assert.ok(!ref.reasons.some((d) => d.id === "MOTIF_TEST"));
});
test("sans filtre ID08 compte une fois une simulation aux motifs multiples", () => {
  const r = calcul(
    "ID08",
    cas(),
    {},
    { metric_ids: ["presented_reason"], measure: "percent" },
  );
  assert.equal(r.data.series.length, 1);
  const c = r.data.summary[0].cell;
  assert.equal(c.numerator, 2);
  assert.equal(c.denominator, 4);
});

test("filtre la courbe sur les issues choisies et compte le mode renseigné des anciens résultats", () => {
  const rows = cas();
  const sansAmbulance = calcul(
    "V10",
    rows,
    { issue_ids: [dap] },
    { measure: "count", grain: "week" },
  );
  assert.equal(
    sansAmbulance.data.series.find((s) => s.id === "Ambulance").points[0].cell
      .value,
    0,
  );
  const anterieurs = cas();
  delete anterieurs[0].events[1].transport_composition;
  const anciensModes = calcul("V08", anterieurs);
  assert.equal(cell(anciensModes, pmt, "Ambulance", "count").value, 1);
});

function verifierLegendeFiches(r) {
  assert.deepEqual(
    r.data.series[0].period_metrics.map((m) => [m.key, m.cell.value]),
    [
      ["count", 2],
      ["rate", 50],
      ["denominator", 4],
    ],
  );
}

test("la courbe des fiches suit le résultat courant et dédoublonne les deux actions de la même simulation", async () => {
  const payload = await readFile(
    new URL("./temoins/parcours.ndjson", import.meta.url),
    "utf8",
  );
  const events = payload
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line))
    .filter((e) => e.simulation_id === "avec-document")
    .map((e) => ({ ...e, is_test: false }));
  const r = reduceLifecycle(events, { now: asOf }).rows[0];
  const query = {
    metric_ids: ["presented_reason", "ID09", "ID10", "ID11"],
    measure: "count",
    grain: "day",
  };
  const courbes = (rows) =>
    calcul("ID08", rows, {}, query)
      .data.series.slice(1)
      .map((s) => s.period_metrics.map((m) => m.cell.value));
  assert.deepEqual(courbes([{ ...r, events }]), [
    [1, 100, 1],
    [0, null, 0],
    [1, 100, 1],
  ]);
  assert.deepEqual(courbes([{ ...r, currentR2: null, events }]), [
    [0, null, 0],
    [0, null, 0],
    [0, null, 0],
  ]);
});
