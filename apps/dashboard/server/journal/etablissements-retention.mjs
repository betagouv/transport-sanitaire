// Identifie la première action observée sur l’historique puis compte les retours sur intervalles complets.
import { reduceLifecycle } from "../reference/cycle.mjs";
import { grouperParcours, jour, serviceSelectionne } from "./cohorte.mjs";
import { nombre, nommer, ratio } from "./etablissements-mesures.mjs";
import { bornes, numeroIntervalle } from "./etablissements-series.mjs";

const datesActions = {
  p0_viewed: "started",
  p1_started: "p1At",
  r2_viewed: "firstR2",
  r3_viewed: "firstR3",
};

export function retentionEtablissements(cohorte, q, { source, filters = {} }) {
  const action = q.local_filters?.retention_action ?? "p0_viewed",
    grain = q.grain ?? "day";
  const obs = historique(source, cohorte.period, filters);
  if (!obs || !Object.hasOwn(datesActions, action))
    return {
      data: null,
      warnings: [
        "L’historique antérieur et la continuité de la collecte sont nécessaires pour identifier la première action observée.",
      ],
    };
  const sites = parSite(obs, datesActions[action], cohorte.period, grain);
  const end = numeroIntervalle(cohorte.period.to, grain);
  const debut = sites.reduce((v, s) => Math.min(v, s.origine), end + 1);
  const points = [];
  for (let k = 0; k <= end - debut; k++)
    points.push(retour(sites, k, grain, cohorte));
  return {
    data: {
      kind: "retention",
      action,
      mode: sites.length === 1 ? "volume" : "percent",
      points,
      summary: [
        nommer("cohort", "Établissements de la cohorte", nombre(sites.length)),
      ],
    },
    warnings: [],
  };
}
function historique(source, p, f) {
  if (!source?.events?.length) return null;
  const fin = Date.parse(source.asOf);
  const ev = source.events.filter(
    (e) =>
      !e.is_test &&
      Date.parse(e.received_at) <= fin &&
      Date.parse(e.occurred_at) <= fin,
  );
  if (!couverture(ev, p, fin)) return null;
  const groupes = grouperParcours(ev);
  return projeter(groupes, p, f, source.asOf);
}
function projeter(groupes, p, f, asOf) {
  const rows = [];
  for (const journal of groupes.values()) {
    const origin =
      journal.find((e) => e.type === "simulation_started") ?? journal[0];
    if (jour(origin.occurred_at) > p.to || !selectionne(origin, f)) continue;
    if (
      journal.some((e) => e.contrat_incompatible) ||
      !origin.simulation_id ||
      !["10.2.2", "10.2.3"].includes(origin.model_version)
    )
      return null;
    const rangs = new Set(journal.map((e) => e.sequence));
    if (
      origin.type !== "simulation_started" ||
      origin.sequence !== 1 ||
      rangs.size !== Math.max(...rangs)
    )
      return null;
    if (!origin.establishment_id) continue;
    const {
      rows: [r],
    } = reduceLifecycle(journal, { now: asOf });
    rows.push({ est: origin.establishment_id, row: r });
  }
  return rows;
}
function couverture(events, p, asOf) {
  if (!events.length) return false;
  const hour = (k) => Math.floor(Date.parse(k) / 3600000);
  const start = events.reduce(
    (a, e) => Math.min(a, hour(e.occurred_at)),
    Infinity,
  );
  if (jour(start * 3600000) >= p.from) return false;
  const pulse = new Set(
    events.filter((e) => e.type === "alive").map((e) => hour(e.occurred_at)),
  );
  for (
    let h = start;
    h <= Math.floor(asOf / 3600000) && jour(h * 3600000) <= p.to;
    h++
  )
    if (!pulse.has(h)) return false;
  return true;
}
function selectionne(e, f) {
  const dans = (selection, valeur) =>
    !selection?.length ||
    selection.includes(valeur) ||
    (e.contrat_incompatible && valeur == null);
  return (
    dans(f.establishment_ids, e.establishment_id) &&
    dans(f.service_ids, e.service_id) &&
    serviceSelectionne(e, f, e.contrat_incompatible) &&
    dans(f.version_ids, e.model_version)
  );
}
function parSite(obs, key, p, grain) {
  const groupes = Map.groupBy(
    obs.filter(({ row: r }) => r[key] != null),
    (r) => r.est,
  );
  const result = [];
  for (const rs of groupes.values()) {
    const dates = rs
      .map((r) => jour(r.row[key]))
      .filter((d) => d <= p.to)
      .sort();
    if (!dates.length || dates[0] < p.from) continue;
    const origine = numeroIntervalle(dates[0], grain);
    const actions = Map.groupBy(
      dates.slice(1),
      (d) => numeroIntervalle(d, grain) - origine,
    );
    result.push({ origine, actions });
  }
  return result;
}
function retour(sites, offset, grain, c) {
  let observables = 0,
    revenus = 0,
    actions = 0;
  for (const s of sites) {
    const fin = bornes(s.origine + offset, grain)[1];
    if (offset > 0 && (fin > c.period.to || fin >= jour(c.asOf))) continue;
    observables++;
    const n = s.actions.get(offset)?.length ?? 0;
    actions += n;
    if (offset === 0 || n > 0) revenus++;
  }
  return {
    offset,
    returned_establishments: nombre(revenus),
    observable_establishments: nombre(observables),
    retention: ratio(revenus, observables),
    repeat_actions: nombre(actions),
    complete_interval: observables > 0,
  };
}
