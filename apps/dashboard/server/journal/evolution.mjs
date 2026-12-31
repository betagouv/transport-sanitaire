import { jourDeParis } from "./cohorte.mjs";
import {
  cellule,
  indicateursDuGroupe,
  indicateursParcours,
} from "./indicateurs.mjs";

const mesures = {
  S_TIME: ["S01", "S03", "S08"],
  K12: ["K01"],
  P10: ["P01"],
  ID08: ["ID09"],
};
export function evolution(cohorte, requete, cap, totaux) {
  const ids = requete.metric_ids?.length
    ? requete.metric_ids
    : mesures[cap.block_id];
  if (
    !ids ||
    ids.some((id) => !cap.metric_ids.includes(id) || id === "presented_reason")
  )
    return null;
  const grain = requete.grain ?? "day",
    unite = requete.measure ?? "count";
  if (!cap.grains.includes(grain) || !cap.measures.includes(unite)) return null;
  const result = ids.map((id) => ({
    id,
    label: id,
    points: [],
    ...(totaux && { period_metrics: totaux[id]?.metrics }),
  }));
  for (const groupe of grouperParIntervalle(cohorte, grain)) {
    const { period } = groupe;
    const values =
      cap.block_id === "P10"
        ? indicateursParcours(groupe)
        : indicateursDuGroupe(cohorte.cycle, groupe).values;
    for (const s of result) {
      s.points.push(point(values[s.id]?.metrics ?? [], unite, period.from));
    }
  }
  return { kind: "series", series: result };
}
function grouperParIntervalle(cohorte, grain) {
  const groupes = [];
  const parJour = new Map();
  for (const period of intervalles(cohorte.period, grain)) {
    const groupe = { period, p0: [], p1: [] };
    groupes.push(groupe);
    for (const jour of intervalles(period, "day"))
      parJour.set(jour.from, groupe);
  }
  for (const parcours of cohorte.rows) {
    if (parcours.started != null)
      parJour.get(jourDeParis(parcours.started))?.p0.push(parcours);
    if (parcours.p1At != null)
      parJour.get(jourDeParis(parcours.p1At))?.p1.push(parcours);
  }
  return groupes;
}

export function* intervalles(p, grain) {
  let start = p.from;
  while (start <= p.to) {
    const at = new Date(`${start}T12:00:00Z`);
    if (grain === "week")
      at.setUTCDate(at.getUTCDate() + ((7 - at.getUTCDay()) % 7));
    if (grain === "month") at.setUTCMonth(at.getUTCMonth() + 1, 0);
    if (grain === "quarter")
      at.setUTCMonth(Math.floor(at.getUTCMonth() / 3) * 3 + 3, 0);
    const end = at.toISOString().slice(0, 10);
    if (end >= p.to) {
      yield { from: start, to: p.to };
      return;
    }
    yield { from: start, to: end };
    at.setUTCDate(at.getUTCDate() + 1);
    start = at.toISOString().slice(0, 10);
  }
}

export function masquerIntervallesExclus(data, cohorte, grain = "day") {
  if (
    data?.kind !== "series" ||
    (!cohorte.joursSansParcoursExploitable?.size &&
      !cohorte.joursPartiels?.size)
  )
    return data;
  const nonObservables = new Set();
  for (const period of intervalles(cohorte.period, grain)) {
    const jours = [...intervalles(period, "day")].map((p) => p.from);
    if (
      jours.every((d) => cohorte.joursSansParcoursExploitable.has(d)) ||
      (jours.some((d) => cohorte.joursPartiels.has(d)) &&
        !jours.some((d) => cohorte.joursObserves.has(d)))
    )
      nonObservables.add(period.from);
  }
  for (const serie of data.series) {
    for (const point of serie.points) {
      if (nonObservables.has(point.period_start)) {
        point.cell = {
          status: "unavailable",
          value: null,
          unit: point.cell.unit,
        };
        point.interval_metrics = [];
      }
    }
  }
  return data;
}
function point(metrics, unite, date) {
  const cell = metrics.find(
    (m) => m.cell.unit === unite && m.key !== "denominator",
  )?.cell;
  return {
    period_start: date,
    cell: cell ?? cellule(null, unite),
    interval_metrics: metrics,
  };
}
