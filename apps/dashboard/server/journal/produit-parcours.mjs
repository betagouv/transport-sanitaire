// Mesure les passages entre les jalons affichés de la cohorte et des révisions sélectionnées.
import { nombre, ratio } from "./etablissements-mesures.mjs";

const parcours = {
  P07: [
    ["P0", "P0 · Écran d’entrée affiché"],
    ["P1_first", "P1 · Première question affichée"],
    ["P1_last", "P1 · Dernière question applicable affichée"],
    ["P2_first", "P2 · Première question affichée"],
    ["P2_last", "P2 · Dernière question applicable affichée"],
    ["R2", "R2 · Résultat affiché"],
  ],
  P08: [
    ["R2_completable", "R2 · Document complétable"],
    ["P3_first", "P3 · Première question affichée"],
    ["P3_last", "P3 · Dernière question applicable affichée"],
    ["R3", "R3 · Document correspondant affiché"],
  ],
};
export const jalonsProduit = Object.entries(parcours).flatMap(
  ([block_id, steps]) =>
    steps.slice(0, -1).map(([id, label]) => ({ id, label, block_id })),
);

export function entonnoir(rows, q) {
  const steps = parcours[q.block_id];
  if (!steps) return { data: null, warnings: ["Indicateur inconnu."] };
  const start = q.local_filters?.start_stage_id ?? steps[0][0];
  const index = steps.findIndex(([id]) => id === start);
  if (index < 0 || index >= steps.length - 1)
    return {
      data: null,
      warnings: ["L’étape de départ ne correspond pas à cet entonnoir."],
    };
  const populations = rows
    .map(q.block_id === "P07" ? jalonsEligibilite : jalonsDocument)
    .filter((r) => r.has(start));
  return progression(steps.slice(index), populations);
}

function progression(steps, populations) {
  const warnings = new Set();
  const counts = steps.map(
    ([id]) => populations.filter((r) => r.has(id)).length,
  );
  const stages = steps.map(([id, label], i) => {
    const prev = i === 0 ? undefined : steps[i - 1][0];
    const reached = counts[i],
      previous = counts[i - 1];
    const joint =
      prev && populations.filter((r) => r.has(prev) && r.has(id)).length;
    if (prev && joint !== reached)
      warnings.add(
        "Certains parcours ont atteint un jalon sans affichage observé du précédent. La déperdition entre ces étapes est indéterminée.",
      );
    return etape({
      id,
      label,
      reached,
      previous,
      base: populations.length,
      comparable: joint === reached,
    });
  });
  return {
    data: { kind: "funnel", baseline_stage_id: steps[0][0], stages },
    warnings: [...warnings],
  };
}
function etape({ id, label, reached, previous, base, comparable }) {
  const first = previous === undefined,
    lost = previous - reached;
  const transition = (unit, calculate) =>
    first
      ? sansObjet(unit)
      : comparable
        ? calculate()
        : {
            status: "unavailable",
            unit,
            value: null,
            reason_code: "coverage_missing",
          };
  return {
    id,
    label,
    reached: nombre(reached),
    from_baseline: ratio(reached, base),
    from_previous: transition("percent", () => ratio(reached, previous)),
    lost_from_previous: transition("count", () => nombre(lost)),
    loss_from_baseline: transition("percent", () => ratio(lost, base)),
    loss_from_previous: transition("percent", () => ratio(lost, previous)),
  };
}
function jalonsEligibilite(row) {
  const vus = new Set(["P0", ...Object.keys(row.milestones)]);
  if (row.firstR2 != null) vus.add("R2");
  return vus;
}
function jalonsDocument(row) {
  const vus = new Set();
  if (!row.currentR2?.canComplete) return vus;
  const revision = row.currentR2.revision;
  vus.add("R2_completable");
  let active;
  for (const e of evenementsOuverts(row.events)) {
    if (e.type === "result_displayed") active = e.revision;
    if (e.type === "result_invalidated" && active === e.revision)
      active = undefined;
    if (
      e.type === "phase_boundary_displayed" &&
      e.screen === "P3" &&
      active === revision &&
      (!e.revision || e.revision === revision)
    )
      vus.add(`P3_${e.boundary}`);
  }
  if (row.currentR3?.revision === revision) vus.add("R3");
  return vus;
}
function sansObjet(unit) {
  return {
    status: "not_applicable",
    unit,
    value: null,
    reason_code: "first_stage",
  };
}

export function* evenementsOuverts(events) {
  for (const e of events.toSorted(
    (a, b) =>
      Date.parse(a.occurred_at) - Date.parse(b.occurred_at) ||
      a.sequence - b.sequence,
  )) {
    if (e.type === "simulation_closed" && e.closure_reason !== "inactivity")
      return;
    yield e;
  }
}
