// Exerce les agrégats sur les parcours fictifs de la recette du dossier d’intégration.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { construire } from "../server/journal/cohorte.mjs";
import { evolution } from "../server/journal/evolution.mjs";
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
  assert.equal(
    construire({ events: events.slice(1), asOf }, period, {}).available,
    false,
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
