const VERSION_DU_CYCLE = "10.2.3";

export function resumerCycle({ rows, regle, seuil, doublons }) {
  const compter = (predicat) => rows.filter(predicat).length;
  return {
    version: VERSION_DU_CYCLE,
    regle: { id: regle.id, seuil_minutes: regle.seuil_minutes },
    inactivityMs: seuil,
    rows,
    duplicatesRemoved: doublons,
    started: compter((s) => s.started !== undefined),
    eligibilityReached: compter((s) => s.firstR2 !== null),
    successful: compter((s) => s.status === "success"),
    abandoned: compter((s) => s.status === "abandoned"),
    inProgress: compter((s) => s.status === "in_progress"),
    uncertain: compter((s) => s.uncertain),
    stops: compterLesArrets(rows),
  };
}

function compterLesArrets(rows) {
  const stops = {};
  for (const s of rows) {
    if (s.p09Page) stops[s.p09Page] = (stops[s.p09Page] ?? 0) + 1;
  }
  return stops;
}
