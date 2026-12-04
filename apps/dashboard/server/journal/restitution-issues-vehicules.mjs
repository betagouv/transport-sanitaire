// Présente les effectifs en tableaux et recalcule chaque intervalle et sa synthèse.

import { intervalles } from "./evolution.mjs";
import { cellule } from "./indicateurs.mjs";
import { trierLignes } from "./tri-tableaux.mjs";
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
  return { key, label, type, sortable: true };
}
export function tableau(type, nom, second, libelle, lignes, sort) {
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
    rows: trierLignes(rows, sort),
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
  const series = seriesSurLaPeriode(lignes, mesures, calculer, unit, values);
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

function seriesSurLaPeriode(lignes, mesures, calculer, unit, values) {
  const counts = unit === "count" ? values : calculer(lignes, "count");
  const rates = unit === "percent" ? values : calculer(lignes, "percent");
  return mesures.map(({ id, label }) => ({
    id,
    label,
    points: [],
    period_metrics: [
      { key: "count", label: "Simulations", cell: counts.get(id) },
      { key: "rate", label: "Part", cell: rates.get(id) },
      {
        key: "denominator",
        label: "Base",
        cell: cellule(rates.get(id).denominator ?? null),
      },
    ],
  }));
}
