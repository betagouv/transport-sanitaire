// Trie le jeu complet avant pagination ou limitation, sur le libellé visible ou la valeur numérique.
import { ecrans, modes } from "../../libelles.js";

export function trierLignes(rows, sort = []) {
  if (!sort.length) return rows;
  return rows.sort((a, b) => {
    for (const { key, direction } of sort) {
      const x = valeur(a, key),
        y = valeur(b, key);
      if (x === y) continue;
      if (x == null) return 1;
      if (y == null) return -1;
      const diff = typeof x === "number" ? x - y : x.localeCompare(y, "fr");
      if (diff) return direction === "desc" ? -diff : diff;
    }
    return 0;
  });
}

// ---- implémentation ----
function valeur(row, key) {
  const dim = row.dimensions.find((d) => d.key === key);
  if (dim) {
    if (key === "mode") return modes[dim.label] ?? dim.label;
    if (key === "screen") return ecrans[dim.label] ?? dim.label;
    return dim.label;
  }
  const cell = row.metrics.find((m) => m.key === key)?.cell;
  if (cell?.reason_code === "mode_not_applicable") return 0;
  return cell?.value;
}
