import { createHash } from "node:crypto";
import {
  adoption,
  mesure,
  metriquesDAdoption,
  nombre,
  nommer,
  parcoursEtablissements,
  referenceManquante,
  statistiques,
} from "./etablissements-mesures.mjs";

const noms = {
  A01: "Établissements actifs",
  A02: "Établissements avec R2",
  A03: "Établissements avec R3",
  A04: "Établissements ayant donné un avis",
  A05: "Simulations par établissement actif",
  A06: "R2 par établissement actif",
  A07: "R3 par établissement actif",
  A13: "Simulations non éligibles",
  establishments_over_threshold_r2: "Établissements au seuil de R2",
  establishments_over_threshold_r3: "Établissements au seuil de R3",
};
export function serieEtablissements(rows, period, q, diffusions = null) {
  const ids = q.metric_ids ?? [q.metric_id ?? "A01"],
    grain = q.grain ?? "day",
    unit = q.measure ?? "count",
    threshold = q.local_filters?.threshold ?? 1;
  if (!parametresValides(ids, threshold))
    return { data: null, warnings: ["Paramètres de série invalides."] };
  const serie = ids.map((id) => ({ id, label: noms[id], points: [] }));
  definirPoints(serie, rows, period, grain, unit, threshold, diffusions);
  const total = statistiques(rows);
  const adoptionDeLaPeriode = diffusions
    ? adoption(rows, period, diffusions)
    : null;
  for (const s of serie) {
    s.period_metrics = mesure(s.id, total, adoptionDeLaPeriode) ?? [
      nommer("count", noms[s.id], point(s.id, total, "count", threshold).cell),
    ];
  }
  const summary = ids.map((id) =>
    nommer(
      id,
      noms[id],
      point(id, total, unit, threshold, adoptionDeLaPeriode).cell,
    ),
  );
  return {
    data: { kind: "series", series: serie, summary },
    warnings: avertissements(ids, unit, diffusions),
  };
}
function parametresValides(ids, threshold) {
  return (
    Number.isSafeInteger(threshold) &&
    threshold >= 1 &&
    ids.every((id) => Object.hasOwn(noms, id))
  );
}
function avertissements(ids, unit, diffusions) {
  if (diffusions || unit !== "percent") return [];
  return ids.some((id) => Object.hasOwn(metriquesDAdoption, id))
    ? [referenceManquante]
    : [];
}
export function numeroIntervalle(date, grain) {
  const dt = new Date(`${date}T00:00:00Z`);
  const days = dt.getTime() / 86400000,
    months = dt.getUTCFullYear() * 12 + dt.getUTCMonth();
  return {
    day: days,
    week: Math.floor((days + 3) / 7),
    month: months,
    quarter: Math.floor(months / 3),
  }[grain];
}
export function bornes(n, grain) {
  if (grain === "day" || grain === "week") {
    const days = grain === "week" ? n * 7 - 3 : n;
    return [
      datestr(days * 86400000),
      datestr((days + (grain === "week" ? 6 : 0)) * 86400000),
    ];
  }
  const width = grain === "quarter" ? 3 : 1,
    m = n * width;
  return [
    datestr(Date.UTC(1970, m - 1970 * 12, 1)),
    datestr(Date.UTC(1970, m - 1970 * 12 + width, 0)),
  ];
}
function datestr(t) {
  return new Date(t).toISOString().slice(0, 10);
}
function point(id, s, unit, threshold, adoption = null) {
  const notApplicable = {
    value: null,
    status: "not_applicable",
    unit,
    reason_code: "measure_not_applicable",
  };
  const groupes = {
    A01: s.p0,
    A02: s.r2,
    A03: s.r3,
    A04: s.cliques,
    A05: s.p0,
    A06: s.p0,
    A07: s.p0,
    A13: s.nonEligibleEst,
  };
  if (Object.hasOwn(groupes, id)) {
    const cell =
      mesure(id, s, adoption).find(
        (m) => m.key !== "denominator" && m.cell.unit === unit,
      )?.cell ?? notApplicable;
    const membres = Object.hasOwn(metriquesDAdoption, id)
      ? (adoption?.[metriquesDAdoption[id]] ?? groupes[id])
      : groupes[id];
    return { cell, members: membres };
  }
  const field = id.endsWith("_r2") ? "r2" : "r3";
  const members = [...s.org]
    .filter(([, rs]) => rs.filter((r) => r[field]).length >= threshold)
    .map(([k]) => k);
  return {
    cell: unit === "count" ? nombre(members.length) : notApplicable,
    members,
  };
}

function definirPoints(
  serie,
  rows,
  period,
  grain,
  unit,
  threshold,
  diffusions,
) {
  const groupes = Map.groupBy(rows, (r) => numeroIntervalle(r.date, grain));
  for (
    let n = numeroIntervalle(period.from, grain);
    n <= numeroIntervalle(period.to, grain);
    n++
  ) {
    const [debut, fin] = afficherIntervalle(n, grain, period),
      intervalle = groupes.get(n) ?? [],
      s = statistiques(intervalle),
      adoptionDeLIntervalle = diffusions
        ? adoption(intervalle, { from: debut, to: fin }, diffusions)
        : null;
    for (const serieMesure of serie) {
      const { cell, members } = point(
        serieMesure.id,
        s,
        unit,
        threshold,
        adoptionDeLIntervalle,
      );
      serieMesure.points.push({
        period_start: debut,
        period_end: fin,
        cell,
        establishment_ids: members.sort().slice(0, 50),
        establishment_count: members.length,
        members_complete: members.length <= 50,
      });
    }
  }
}
function afficherIntervalle(n, grain, period) {
  const [debut, fin] = bornes(n, grain);
  return [
    n === numeroIntervalle(period.from, grain) ? period.from : debut,
    n === numeroIntervalle(period.to, grain) ? period.to : fin,
  ];
}

export function membresEtablissements(
  cohorte,
  q,
  references = {},
  diffusions = null,
) {
  if (!cohorte.available || !intervalleValide(cohorte.period, q)) return null;
  const threshold = q.local_filters?.threshold ?? 1,
    size = q.page_size ?? 50;
  if (
    !Number.isSafeInteger(size) ||
    size < 1 ||
    size > 200 ||
    !Number.isSafeInteger(threshold) ||
    threshold < 1 ||
    !Object.hasOwn(noms, q.metric_id)
  )
    return null;
  const intervalle = { from: q.period_start, to: q.period_end };
  const rows = parcoursEtablissements(cohorte.rows, intervalle);
  const adoptionDeLIntervalle = diffusions
    ? adoption(rows, intervalle, diffusions)
    : null;
  const { members } = point(
    q.metric_id,
    statistiques(rows),
    "count",
    threshold,
    adoptionDeLIntervalle,
  );
  return pageMembres(q, references, members, threshold, size);
}
function pageMembres(q, references, members, threshold, size) {
  const token = cleMembres(q, threshold, size);
  if (q.cursor != null && typeof q.cursor !== "string") return null;
  const match = q.cursor?.match(/^([a-f0-9]{20}):(\d+)$/);
  if (q.cursor && (!match || match[1] !== token)) return null;
  const start = Number(match?.[2] ?? 0),
    end = start + size;
  if (!Number.isSafeInteger(start) || start > members.length) return null;
  const labels = new Map(
    (references?.establishments ?? []).map((d) => [d.id, d.label]),
  );
  return {
    snapshot_id: q.snapshot_id,
    total: members.length,
    establishments: members
      .sort()
      .slice(start, end)
      .map((id) => ({ id, label: labels.get(id) ?? id })),
    next_cursor: end < members.length ? `${token}:${end}` : null,
  };
}
function intervalleValide(period, q) {
  if (
    q.block_id !== "A12" ||
    !["day", "week", "month", "quarter"].includes(q.grain) ||
    typeof q.period_start !== "string" ||
    q.period_start < period.from ||
    q.period_start > period.to
  )
    return false;
  const n = numeroIntervalle(q.period_start, q.grain);
  if (!Number.isFinite(n)) return false;
  const [start, end] = afficherIntervalle(n, q.grain, period);
  return start === q.period_start && end === q.period_end;
}

function cleMembres(q, threshold, size) {
  return createHash("sha256")
    .update(
      JSON.stringify([
        q.snapshot_id,
        q.metric_id,
        q.grain,
        q.period_start,
        q.period_end,
        threshold,
        size,
      ]),
    )
    .digest("hex")
    .slice(0, 20);
}
