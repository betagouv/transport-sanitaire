// Exerce les tris sur les valeurs affichées et le maintien de l’ordre du journal à égalité.
import assert from "node:assert/strict";
import { test } from "node:test";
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
