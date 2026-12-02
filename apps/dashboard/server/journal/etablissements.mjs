// Interroge les mesures d'activité selon la cohorte P0, les filtres locaux et les preuves disponibles.
import {
  mesure,
  nombre,
  nommer,
  parcoursEtablissements,
  ratio,
  referenceManquante,
  statistiques,
} from "./etablissements-mesures.mjs";
import { retentionEtablissements } from "./etablissements-retention.mjs";
import { serieEtablissements } from "./etablissements-series.mjs";
import { tableauEtablissements } from "./etablissements-tableaux.mjs";

export function etablissements(cohorte, query, context = {}) {
  if (!cohorte.available) return { data: null, warnings: [cohorte.reason] };
  const id = query.block_id;
  if (id === "A10") return retentionEtablissements(cohorte, query, context);
  const rows = parcoursEtablissements(cohorte.rows, cohorte.period);
  if (["A08", "A09", "A11", "A16"].includes(id)) {
    const data = tableauEtablissements(rows, query, context.references);
    return {
      data,
      warnings: [
        referenceManquante +
          " Seules les lignes observées peuvent être présentées.",
      ],
    };
  }
  if (id === "A12") return serieEtablissements(rows, cohorte.period, query);
  const stats = statistiques(rows);
  if (id === "A14" || id === "A15")
    return { data: repartition(stats, id), warnings: [] };
  const metrics = mesure(id, stats);
  return {
    data: metrics ? { kind: "kpi", metrics } : null,
    warnings: ["A01", "A02", "A03"].includes(id) ? [referenceManquante] : [],
  };
}
function repartition(s, id) {
  const n = (id === "A14" ? s.p1r2 : s.p1r3).length,
    d = s.p1.length;
  const stage = id === "A14" ? "résultat d’éligibilité" : "document préparé vu";
  const categorie = (key, label, count) => ({
    id: key,
    label,
    count: nombre(count),
    share: ratio(count, d),
  });
  return {
    kind: "donut",
    items: [
      categorie("with", `Avec ${stage}`, n),
      categorie("without", `Sans ${stage}`, d - n),
    ],
    summary: [
      nommer("total", "Établissements ayant initié une simulation", nombre(d)),
    ],
  };
}
