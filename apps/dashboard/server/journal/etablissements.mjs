import {
  adoption,
  mesure,
  metriquesDAdoption,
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
  const diffusions = context.diffusions ?? null;
  if (id === "A10") return retentionEtablissements(cohorte, query, context);
  if (["A08", "A09", "A11", "A16"].includes(id))
    return tableau(cohorte, query, context.references, diffusions);
  const rows = parcoursEtablissements(cohorte.rows, cohorte.period);
  if (id === "A12")
    return serieEtablissements(rows, cohorte.period, query, diffusions);
  const stats = statistiques(rows);
  if (id === "A14" || id === "A15")
    return { data: repartition(stats, id), warnings: [] };
  const adoptionDeLaPeriode =
    diffusions && metriquesDAdoption[id]
      ? adoption(rows, cohorte.period, diffusions)
      : null;
  const metrics = mesure(id, stats, adoptionDeLaPeriode);
  return {
    data: metrics ? { kind: "kpi", metrics } : null,
    warnings: metriquesDAdoption[id] && !diffusions ? [referenceManquante] : [],
  };
}
function tableau(cohorte, query, references, diffusions) {
  const deployes =
    diffusions && ["A08", "A16"].includes(query.block_id)
      ? diffusions.deployesAu(cohorte.period.to)
      : [];
  return {
    data: tableauDansOrdreDuJournal(cohorte, query, references, deployes),
    warnings: diffusions
      ? []
      : [
          referenceManquante +
            " Seules les lignes observées peuvent être présentées.",
        ],
  };
}
function tableauDansOrdreDuJournal(cohorte, query, references, deployes) {
  const reception = cohorte.rows.toSorted(
    (a, b) => (a.rangJournal ?? 0) - (b.rangJournal ?? 0),
  );
  return tableauEtablissements(
    parcoursEtablissements(reception, cohorte.period),
    query,
    references,
    deployes,
  );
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
      categorie("with", `Avec un ${stage}`, n),
      categorie("without", `Sans ${stage}`, d - n),
    ],
    summary: [
      nommer("total", "Établissements ayant initié une simulation", nombre(d)),
    ],
  };
}
