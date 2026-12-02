// Établit la cohorte, les révisions courantes et la couverture au même instant.
import { reduceLifecycle } from "../reference/cycle.mjs";

const paris = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Paris",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
export function jour(at) {
  return paris.format(new Date(at));
}
export function construire({ events, asOf }, period, filters) {
  const cutoff = Date.parse(asOf);
  const items = visibles(events, cutoff);
  const byId = Map.groupBy(
    items.filter((e) => e.type !== "alive"),
    (e) => e.simulation_id ?? e.event_id,
  );
  const selectionnee = selection(byId, period, filters);
  const { groupes, versions } = selectionnee;
  const raison = couverture(selectionnee, items, period, cutoff);
  if (raison)
    return { available: false, reason: raison, versions: [...versions] };
  const data = groupes.flat(),
    rows = reduceLifecycle(data, { now: asOf }).rows;
  return {
    available: true,
    versions: [...versions],
    data,
    rows: rows.map((r) => ({ ...r, events: byId.get(r.id) })),
    asOf,
    period,
  };
}
function couverture(
  { versions, incompatible, lacunes },
  items,
  period,
  cutoff,
) {
  if (incompatible)
    return "Le journal contient un parcours dont le contrat n’est pas pris en charge.";
  if ([...versions].some((v) => !["10.2.2", "10.2.3"].includes(v)))
    return "Version non qualifiée.";
  if (lacunes) return "Le journal contient un parcours incomplet.";
  if (!heuresCouvertes(items, period, cutoff))
    return "La collecte horaire ne couvre pas toute la période.";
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
  const groupes = [],
    versions = new Set();
  let lacunes = false,
    incompatible = false;
  for (const journal of byId.values()) {
    const first =
      journal.find((e) => e.type === "simulation_started") ?? journal[0];
    const intent = journal.find((e) => e.type === "intent_selected")?.intent;
    const horsContrat = journal.some((e) => e.contrat_incompatible);
    if (!accepte(first, intent, filters, horsContrat)) continue;
    const entrees = journal.filter((e) =>
      ["simulation_started", "phase_entered"].includes(e.type),
    );
    // Sans entrée reconnue, le signal hors contrat porte sur le jour observé.
    const dates = entrees.length
      ? entrees
      : journal.filter((e) => e.contrat_incompatible);
    const inScope = dates.some((e) => {
      const date = jour(e.occurred_at);
      return date >= period.from && date <= period.to;
    });
    if (!inScope) continue;
    if (first.model_version) versions.add(first.model_version);
    if (horsContrat) {
      incompatible = true;
      continue;
    }
    if (incomplet(journal, first)) lacunes = true;
    groupes.push(journal);
  }
  return { groupes, versions, lacunes, incompatible };
}
function incomplet(journal, first) {
  const rangs = new Set(journal.map((e) => e.sequence));
  return (
    !first.simulation_id ||
    typeof first.model_version !== "string" ||
    first.type !== "simulation_started" ||
    !rangs.has(1) ||
    rangs.size !== Math.max(...rangs)
  );
}
function accepte(e, intent, f, horsContrat) {
  // Quand un ancien format omet une dimension, il ne prouve pas l’exclusion
  // du parcours d’une cohorte filtrée.
  const selected = (a, v) =>
    !a?.length || (horsContrat && v == null) || a.includes(v);
  return (
    selected(f.establishment_ids, e.establishment_id) &&
    selected(f.service_ids, e.service_id) &&
    selected(f.version_ids, e.model_version) &&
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
function heuresCouvertes(events, period, end) {
  const hours = new Set(
    events
      .filter((e) => e.type === "alive")
      .map((e) => Math.floor(Date.parse(e.occurred_at) / 3600000)),
  );
  const start =
    Math.floor(Date.parse(`${period.from}T00:00:00Z`) / 3600000) - 2;
  const last = Math.min(
    Math.floor(end / 3600000),
    Math.floor(Date.parse(`${period.to}T23:59:59Z`) / 3600000),
  );
  if (period.to > jour(end) || last - start > 24 * 366 * 5) return false;
  for (let h = start; h <= last; h++) {
    const date = jour(h * 3600000);
    if (date >= period.from && date <= period.to && !hours.has(h)) return false;
  }
  return true;
}
