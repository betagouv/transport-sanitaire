import assert from "node:assert/strict";
import { test } from "node:test";
import { construire } from "../server/journal/cohorte.mjs";
import { evolution } from "../server/journal/evolution.mjs";
import { simulation } from "./cas-chiffre.fixtures.mjs";

const cap = {
  metric_ids: ["P01", "S01", "S03"],
  grains: ["day", "week", "month", "quarter"],
  measures: ["count", "percent"],
};
const courbe = (cohorte, grain, measure = "count") =>
  evolution(
    cohorte,
    { grain, measure, metric_ids: cap.metric_ids },
    cap,
  ).series.map((s) => s.points.map((p) => p.cell.value));

test("répartit séparément le démarrage et l’entrée en P1 à minuit à Paris, même si le résultat arrive après la période", () => {
  const plage = { from: "2026-11-30", to: "2026-12-01" };
  const dates = [
    "2026-11-30T22:59:00Z",
    "2026-11-30T23:01:00Z",
    "2026-12-01T23:02:00Z",
  ];
  const events = simulation(
    "nuit",
    "hopital-a",
    plage.from,
    "ISSUE_NON_ELIGIBLE",
  ).map((e, i) => ({ ...e, occurred_at: dates[i], received_at: dates[i] }));
  const lire = (instant) => construire({ events, asOf: instant }, plage, {});
  const c = lire(dates[2]);
  for (const grain of ["day", "month"]) {
    assert.deepEqual(courbe(c, grain), [
      [1, 0],
      [0, 1],
      [0, 1],
    ]);
    assert.deepEqual(courbe(c, grain, "percent")[2], [null, 100]);
  }
  for (const grain of ["week", "quarter"])
    assert.deepEqual(courbe(c, grain), [[1], [1], [1]]);
  assert.deepEqual(courbe(lire(dates[1]), "day")[2], [0, 0]);
});
