// Exerce les tris sur les valeurs affichées et le maintien de l’ordre du journal à égalité.

import assert from "node:assert/strict";
import { test } from "node:test";
import { construire } from "../server/journal/cohorte.mjs";
import { etablissements } from "../server/journal/etablissements.mjs";
import { trierLignes } from "../server/journal/tri-tableaux.mjs";

test("trie les écrans sur leur libellé et conserve l’ordre d’observation par défaut", () => {
  const rows = ["R2", "R3"].map((screen) => ({
    dimensions: [{ key: "screen", label: screen }],
    metrics: [],
  }));
  assert.deepEqual(trierLignes([...rows]), rows);
  assert.deepEqual(
    trierLignes([...rows], [{ key: "screen", direction: "asc" }]),
    rows.toReversed(),
  );
});
test("trie les valeurs numériques avant les données absentes dans les deux sens", () => {
  const rows = [10, null, 2, 2].map((value, index) => ({
    index,
    dimensions: [],
    metrics: [{ key: "count", cell: { value } }],
  }));
  const tri = (direction) =>
    trierLignes([...rows], [{ key: "count", direction }]).map((r) => r.index);
  assert.deepEqual(tri("asc"), [2, 3, 0, 1]);
  assert.deepEqual(tri("desc"), [0, 2, 3, 1]);
});

test("garde l’ordre de réception quand un démarrage ancien arrive après les autres", () => {
  const period = { from: "2026-01-02", to: "2026-01-03" };
  const events = demarragesDecales();
  const asOf = "2026-01-05T00:00:00Z";
  const c = construire({ events, asOf }, period, {});
  const query = { block_id: "A08" };
  const labels = (data) =>
    data.rows.map((r) => r.dimensions.map((d) => d.label));
  assert.deepEqual(labels(etablissements(c, query).data), [
    ["b", "Service non renseigné"],
    ["c", "Service non renseigné"],
    ["Établissement non renseigné", "Service non renseigné"],
  ]);
  const sorted = etablissements(c, {
    ...query,
    sort: [{ key: "establishment", direction: "desc" }],
    page_size: 1,
  }).data;
  assert.deepEqual(labels(sorted), [
    ["Établissement non renseigné", "Service non renseigné"],
  ]);
});

function demarragesDecales() {
  const t = Date.parse("2026-01-02T10:00:00Z");
  return ["b", "c", "a"].map((id, i) => ({
    event_id: `${id}-depart`,
    simulation_id: id,
    sequence: 1,
    type: "simulation_started",
    version: "10.2.3",
    model_version: "10.2.3",
    occurred_at: new Date(t + (id === "a" ? 0 : 1000 + i)).toISOString(),
    received_at: new Date(t + 3000 + i).toISOString(),
    activity_origin: "user",
    is_test: false,
    ...(id === "a" ? {} : { establishment_id: id }),
  }));
}
