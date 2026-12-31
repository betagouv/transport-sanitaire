import { reduceLifecycle } from "./cycle.mjs";

const paris = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Paris",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
export function jourDeParis(at) {
  return paris.format(new Date(at));
}
export function grouperParcours(events) {
  return Map.groupBy(
    events.filter((e) => e.type !== "alive").map(evenementDuParcours),
    (e) => e.simulation_id ?? e.event_id,
  );
}
export function serviceSelectionneOuDimensionAbsenteHorsContrat(
  e,
  f,
  horsContrat = false,
) {
  return (
    !f.service_keys?.length ||
    (horsContrat && (e.establishment_id == null || e.service_id == null)) ||
    f.service_keys.includes(JSON.stringify([e.establishment_id, e.service_id]))
  );
}
function evenementDuParcours(entree) {
  if (
    entree.establishment_name === undefined &&
    entree.service_name === undefined
  )
    return entree;
  const { establishment_name, service_name, ...evenement } = entree;
  return evenement;
}
export function construire({ events, asOf }, period, filters) {
  const cutoff = Date.parse(asOf);
  const items = visibles(events, cutoff);
  const byId = grouperParcours(items);
  const selectionnee = selection(byId, period, filters);
  const { groupes, versions, joursExclus, joursObserves } = selectionnee;
  const joursPartiels = couvertureHoraire(items, period, cutoff);
  const notes = notesDeCouverture(selectionnee, joursPartiels);
  const absence = indisponibilite(selectionnee, joursPartiels);
  if (absence)
    return {
      available: false,
      reason: absence,
      ...notes,
      versions: [...versions],
    };
  const data = groupes.flat(),
    { rows, version, regle } = reduceLifecycle(data, { now: asOf });
  const rangJournal = new Map(groupes.map((journal, i) => [journal, i]));
  return {
    available: true,
    ...notes,
    joursPartiels,
    joursObserves,
    joursSansParcoursExploitable: joursExclus.difference(joursObserves),
    versions: [...versions],
    data,
    cycle: { version, regle },
    rows: rows.map((r) => {
      const events = byId.get(r.id);
      return { ...r, events, rangJournal: rangJournal.get(events) };
    }),
    asOf,
    period,
  };
}
function noteAvecExclusions(nombre, portee, communes) {
  const exclusion = nombre
    ? `${nombre} parcours incomplet${nombre > 1 ? "s exclus" : " exclu"} sur ${portee}.`
    : null;
  return [exclusion, ...communes].filter(Boolean).join(" ") || null;
}
function notesDeCouverture(
  { exclus, exclusJournal, horsContrat, nonQualifies },
  joursPartiels,
) {
  const notes = [];
  if (horsContrat)
    notes.push(`${horsContrat} parcours hors contrat sur la sélection.`);
  if (nonQualifies)
    notes.push(
      `${nonQualifies} parcours de version non qualifiée sur la sélection.`,
    );
  const exclusionGlobale = noteAvecExclusions(
    exclusJournal,
    "l’ensemble du journal",
    [],
  );
  const bandeau = [
    joursPartiels?.size
      ? "Couverture partielle du journal sur la période."
      : null,
    exclusionGlobale,
    ...notes,
  ].filter(Boolean);
  if (joursPartiels?.size) notes.push(decrireCouverture(joursPartiels));
  return {
    note: noteAvecExclusions(exclus, "la sélection", notes),
    noteBandeau: bandeau.join(" · ") || null,
  };
}
function indisponibilite(
  { horsContrat, nonQualifies, exclus, groupes },
  joursPartiels,
) {
  if (joursPartiels === null)
    return "La période dépasse la plage de consultation du journal.";
  if (groupes.length) return null;
  if (horsContrat)
    return "Le journal contient un parcours dont le contrat n’est pas pris en charge.";
  if (nonQualifies) return "Version non qualifiée.";
  if (exclus) return "Aucun parcours exploitable sur la sélection.";
  if (joursPartiels.size)
    return "Aucune donnée observable dans cette sélection.";
  return null;
}
function visibles(events, cutoff) {
  return events.filter(
    (e) =>
      !e.is_test &&
      Date.parse(e.occurred_at) <= cutoff &&
      Date.parse(e.received_at) <= cutoff,
  );
}
function selection(byId, period, filters) {
  const selectionnee = {
    groupes: [],
    versions: new Set(),
    joursExclus: new Set(),
    joursObserves: new Set(),
    exclus: 0,
    exclusJournal: 0,
    horsContrat: 0,
    nonQualifies: 0,
  };
  const { groupes, versions, joursExclus, joursObserves } = selectionnee;
  for (const journal of byId.values()) {
    if (sequenceIncompleteDuJournal(journal)) selectionnee.exclusJournal++;
    const first =
      journal.find((e) => e.type === "simulation_started") ?? journal[0];
    const intent = journal.find((e) => e.type === "intent_selected")?.intent;
    const horsContrat = journal.some((e) => e.contrat_incompatible);
    if (!accepte(first, intent, filters, horsContrat)) continue;
    const dates = joursDuParcours(journal, period);
    if (!dates.length) continue;
    const motif = motifExclusionDuParcours(journal);
    if (motif) {
      selectionnee[motif]++;
      for (const date of dates) joursExclus.add(date);
      continue;
    }
    versions.add(first.model_version);
    for (const date of dates) joursObserves.add(date);
    groupes.push(journal);
  }
  return selectionnee;
}
function sequenceIncompleteDuJournal(journal) {
  const rangs = new Set();
  let debut = false;
  let dernier = 0;
  for (const e of journal) {
    if (
      !e.simulation_id ||
      !Number.isSafeInteger(e.sequence) ||
      rangs.has(e.sequence)
    )
      continue;
    rangs.add(e.sequence);
    dernier = Math.max(dernier, e.sequence);
    if (e.sequence === 1 && e.type === "simulation_started") debut = true;
  }
  return rangs.size > 0 && (!debut || rangs.size !== dernier);
}
function joursDuParcours(journal, period) {
  const entrees = journal.filter(
    (e) =>
      e.type === "simulation_started" ||
      (e.type === "phase_entered" && e.screen === "P1"),
  );
  return (entrees.length ? entrees : journal)
    .map((e) => jourDeParis(e.occurred_at))
    .filter((date) => date >= period.from && date <= period.to);
}
export function motifExclusionDuParcours(journal) {
  const first =
    journal.find((e) => e.type === "simulation_started") ?? journal[0];
  const horsContrat = journal.some((e) => e.contrat_incompatible);
  if (horsContrat) return "horsContrat";
  if (
    first.model_version &&
    !["10.2.2", "10.2.3"].includes(first.model_version)
  )
    return "nonQualifies";
  return incomplet(journal, first) ? "exclus" : null;
}
function incomplet(journal, first) {
  const rangs = new Set(journal.map((e) => e.sequence));
  let dernier = 0;
  for (const rang of rangs) {
    if (Number.isSafeInteger(rang) && rang > dernier) dernier = rang;
  }
  return (
    !first.simulation_id ||
    typeof first.model_version !== "string" ||
    first.type !== "simulation_started" ||
    first.sequence !== 1 ||
    rangs.size !== dernier
  );
}
function accepte(e, intent, f, horsContrat) {
  const retenuOuDimensionAbsenteHorsContrat = (a, v) =>
    !a?.length || (horsContrat && v == null) || a.includes(v);
  return (
    retenuOuDimensionAbsenteHorsContrat(
      f.establishment_ids,
      horsContrat ? e.establishment_id : (e.establishment_id ?? ""),
    ) &&
    retenuOuDimensionAbsenteHorsContrat(f.service_ids, e.service_id) &&
    serviceSelectionneOuDimensionAbsenteHorsContrat(e, f, horsContrat) &&
    retenuOuDimensionAbsenteHorsContrat(f.version_ids, e.model_version) &&
    (!f.intention ||
      f.intention === "all" ||
      (horsContrat && intent == null) ||
      {
        eligibility: "eligibilite_seule",
        eligibility_document: "eligibilite_et_prescription",
        unknown: undefined,
      }[f.intention] === intent)
  );
}
function couvertureHoraire(events, period, end) {
  const hour = 3600000;
  const start = Date.parse(period.from) / hour - 2;
  const last = Date.parse(period.to) / hour + 23;
  if (last - start > 24 * 366 * 5) return null;
  const signaux = new Set(
    events
      .filter((e) => e.type === "alive")
      .map((e) => Math.floor(Date.parse(e.occurred_at) / hour)),
  );
  const joursVerifies = new Set();
  const partiels = new Set();
  const derniereHeureRevolue = Math.floor(end / hour) - 1;
  for (let h = start; h <= Math.min(last, derniereHeureRevolue); h++) {
    const date = jourDeParis(h * hour);
    if (date < period.from || date > period.to) continue;
    joursVerifies.add(date);
    if (!signaux.has(h)) partiels.add(date);
  }
  for (
    let t = Date.parse(period.from);
    t <= Date.parse(period.to);
    t += 86400000
  ) {
    const date = new Date(t).toISOString().slice(0, 10);
    if (!joursVerifies.has(date)) partiels.add(date);
  }
  return partiels;
}
function decrireCouverture(jours) {
  const format = new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  const dates = [...jours].sort();
  const detail =
    dates.length <= 3
      ? dates.map((d) => format.format(new Date(d))).join(", ")
      : `${dates.length} jours concernés`;
  return `Couverture partielle du journal sur la période (${detail}).`;
}
