import { jourDeParis } from "./cohorte.mjs";

const etablissementParentTechnique = "11";

export const referenceManquante =
  "Le référentiel daté des établissements et services déployés est indisponible.";
export const metriquesDAdoption = { A01: "p0", A02: "r2", A03: "r3" };
export function parcoursEtablissements(rows, period) {
  return rows
    .filter((r) => r.started != null && dansLaPeriode(r.started, period))
    .map(parcoursDeLaSimulation)
    .filter((r) => r.est !== etablissementParentTechnique);
}
function dansLaPeriode(at, period) {
  const jour = jourDeParis(at);
  return jour >= period.from && jour <= period.to;
}
function parcoursDeLaSimulation(r) {
  const start = r.events.find((e) => e.type === "simulation_started");
  const decision =
    r.currentR2 &&
    r.events.findLast(
      (e) =>
        e.type === "result_displayed" && e.revision === r.currentR2.revision,
    );
  return {
    id: r.id,
    date: jourDeParis(r.started),
    est: start?.establishment_id ?? null,
    service: start?.service_id ?? null,
    intent: r.intent,
    p1: r.p1At != null,
    r2: r.firstR2 != null,
    r3: r.firstR3 != null,
    can: !!r.currentR2?.canComplete,
    doc: !!r.currentR3,
    abandon: r.p1At != null && r.firstR2 == null && !!r.closed,
    issue: decision?.issue,
    feedback: avis(r.events),
  };
}
export function adoption(rows, period, diffusions) {
  const base = diffusions.deployesAu(period.to);
  const comptes = rows.filter((r) => diffusions.compteLe(r.est, r.date));
  const ayant = (predicate) => [
    ...new Set(comptes.filter(predicate).map((r) => r.est)),
  ];
  return {
    base,
    p0: ayant(() => true),
    r2: ayant((r) => r.r2),
    r3: ayant((r) => r.r3),
  };
}
export function nombre(value, unit = "count") {
  return { status: "available", value, unit };
}
export function indisponible(unit) {
  return {
    status: "unavailable",
    value: null,
    unit,
    reason_code: "reference_missing",
  };
}
export function ratio(n, d, unit = "percent") {
  return d
    ? {
        ...nombre((n / d) * (unit === "percent" ? 100 : 1), unit),
        numerator: n,
        denominator: d,
      }
    : {
        status: "not_calculable",
        value: null,
        unit,
        reason_code: "zero_denominator",
        numerator: n,
        denominator: d,
      };
}
export function nommer(key, label, cell) {
  return { key, label, cell };
}
export function statistiques(rows) {
  const org = Map.groupBy(
    rows.filter((r) => r.est),
    (r) => r.est,
  );
  const avec = (predicate) =>
    [...org].filter(([, group]) => group.some(predicate)).map(([id]) => id);
  const count = (predicate) =>
    [...org.values()].reduce(
      (s, group) => s + group.filter(predicate).length,
      0,
    );
  const expose = (r) => r.feedback.R2.exposes + r.feedback.R3.exposes > 0;
  const clique = (r) => r.feedback.R2.cliques + r.feedback.R3.cliques > 0;
  return {
    org,
    p0: [...org.keys()],
    p1: avec((r) => r.p1),
    r2: avec((r) => r.r2),
    r3: avec((r) => r.r3),
    p1r2: avec((r) => r.p1 && r.r2),
    p1r3: avec((r) => r.p1 && r.r3),
    exposes: avec(expose),
    cliques: avec(clique),
    nbP1: count((r) => r.p1),
    nbR2: count((r) => r.r2),
    nbR3: count((r) => r.r3),
    r2Total: rows.filter((r) => r.r2).length,
    nonEligible: rows.filter((r) => r.r2 && r.issue === "ISSUE_NON_ELIGIBLE")
      .length,
    nonEligibleEst: avec((r) => r.r2 && r.issue === "ISSUE_NON_ELIGIBLE"),
  };
}
export function mesure(id, stats, adoption = null) {
  const critere = metriquesDAdoption[id];
  if (critere && adoption) return mesuresDAdoption(critere, adoption);
  if (critere || id === "A04") return mesuresObservees(id, stats);
  if (id === "A13")
    return [
      nommer("count", "Simulations non éligibles", nombre(stats.nonEligible)),
      nommer("denominator", "Simulations avec R2", nombre(stats.r2Total)),
      nommer("rate", "Part", ratio(stats.nonEligible, stats.r2Total)),
    ];
  const volumes = { A05: stats.nbP1, A06: stats.nbR2, A07: stats.nbR3 };
  const n = volumes[id];
  if (n === undefined) return null;
  return [
    nommer(
      "average",
      "Moyenne",
      ratio(n, stats.p0.length, "per_establishment"),
    ),
    nommer("count", "Simulations", nombre(n)),
    nommer("denominator", "Établissements actifs", nombre(stats.p0.length)),
  ];
}
function mesuresDAdoption(critere, adoption) {
  const n = adoption[critere].length,
    base = adoption.base.length;
  return [
    nommer("count", "Établissements", nombre(n)),
    nommer("denominator", "Base", nombre(base)),
    nommer("rate", "Part", ratio(n, base)),
  ];
}
function mesuresObservees(id, stats) {
  const n = stats[metriquesDAdoption[id] ?? "cliques"].length;
  const base = id === "A04" ? stats.exposes.length : null;
  return [
    nommer("count", "Établissements", nombre(n)),
    nommer(
      "denominator",
      "Base",
      base === null ? indisponible("count") : nombre(base),
    ),
    nommer(
      "rate",
      "Part",
      base === null ? indisponible("percent") : ratio(n, base),
    ),
  ];
}
export function avis(events) {
  const ex = { R2: new Set(), R3: new Set() },
    click = { R2: new Set(), R3: new Set() };
  for (const e of [...events].sort((a, b) => a.sequence - b.sequence)) {
    if (e.type === "simulation_closed" && e.closure_reason !== "inactivity")
      break;
    if (!["R2", "R3"].includes(e.screen) || !e.exposure_id) continue;
    const key = JSON.stringify([e.revision, e.document_id, e.exposure_id]);
    if (e.type === "feedback_exposed") ex[e.screen].add(key);
    if (
      e.type === "feedback_clicked" &&
      e.activity_origin === "user" &&
      ex[e.screen].has(key)
    )
      click[e.screen].add(key);
  }
  return Object.fromEntries(
    ["R2", "R3"].map((screen) => [
      screen,
      { exposes: ex[screen].size, cliques: click[screen].size },
    ]),
  );
}
