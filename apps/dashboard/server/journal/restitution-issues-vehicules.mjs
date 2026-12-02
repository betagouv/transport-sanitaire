// Présente les effectifs en tableaux et recalcule chaque intervalle et sa synthèse.

import { intervalles } from "./evolution.mjs";
import { cellule } from "./indicateurs.mjs";
export function manquante(unit, status, reason_code) {
  return { status, reason_code, unit, value: null };
}
export function effectif(n, d, unit) {
  if (unit === "count") return cellule(n);
  const c = d
    ? cellule((100 * n) / d, "percent")
    : manquante("percent", "not_calculable", "zero_denominator");
  return { ...c, numerator: n, denominator: d };
}
function colonne(key, label, type) {
  return { key, label, type, sortable: false };
}
export function tableau(type, nom, second, libelle, lignes) {
  const columns = [
    colonne(type, nom, "dimension"),
    colonne(second, libelle, "dimension"),
    colonne("count", "Simulations", "metric"),
    colonne("share", "Part", "metric"),
  ];
  const rows = lignes.map(({ g, k, count, share }) => ({
    row_id: JSON.stringify([g, k]),
    dimensions: [
      { key: type, id: g, label: g, status: "available" },
      { key: second, id: k, label: k, status: "available" },
    ],
    metrics: [
      { key: "count", label: "Simulations", cell: count },
      { key: "share", label: "Part", cell: share },
    ],
  }));
  return {
    kind: "table",
    columns,
    rows,
    row_count: rows.length,
    next_cursor: null,
    summary: [],
  };
}
export function serie(lignes, options, mesures, calculer) {
  const { c, q } = options;
  const unit = q.measure ?? "count",
    grain = q.grain ?? "day";
  const values = calculer(lignes, unit);
  const series = mesures.map(({ id, label }) => ({ id, label, points: [] }));
  const parJour = Map.groupBy(lignes, (r) => r.date);
  for (const p of intervalles(c.period, grain)) {
    const groupe = [];
    for (const [date, records] of parJour)
      if (date >= p.from && date <= p.to) groupe.push(...records);
    const cells = calculer(groupe, unit);
    for (const s of series)
      s.points.push({
        period_start: p.from,
        period_end: p.to,
        cell: cells.get(s.id),
      });
  }
  return {
    kind: "series",
    series,
    summary: mesures.map(({ id, label }) => ({
      key: id,
      label,
      cell: values.get(id),
    })),
  };
}
