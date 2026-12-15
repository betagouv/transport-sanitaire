import { construire, jourDeParis } from "./cohorte.mjs";
import { nombre, nommer, ratio } from "./etablissements-mesures.mjs";
import { bornes, numeroIntervalle } from "./etablissements-series.mjs";

const datesActions = {
  p0_viewed: "started",
  p1_started: "p1At",
  r2_viewed: "firstR2",
  r3_viewed: "firstR3",
};

const etablissementParentTechnique = "11";

export function retentionEtablissements(cohorte, q, { source, filters = {} }) {
  const action = q.local_filters?.retention_action ?? "p0_viewed",
    grain = q.grain ?? "day";
  const obs = historique(source, cohorte.period, filters);
  if (!obs || !Object.hasOwn(datesActions, action))
    return {
      data: null,
      warnings: ["Aucun historique observable pour cette sélection."],
    };
  const periode = { ...cohorte.period, to: obs.fin };
  const sites = parSite(obs.rows, datesActions[action], periode, grain);
  const end = numeroIntervalle(periode.to, grain);
  const debut = sites.reduce((v, s) => Math.min(v, s.origine), end + 1);
  const points = [];
  for (let k = 0; k <= end - debut; k++)
    points.push(retour(sites, k, grain, periode.to));
  return {
    data: {
      kind: "retention",
      action,
      history_start: obs.debut,
      mode: sites.length === 1 ? "volume" : "percent",
      points,
      summary: [
        nommer("cohort", "Établissements de la cohorte", nombre(sites.length)),
      ],
    },
    warnings: obs.note ? [obs.note] : [],
  };
}
function historique(source, p, f) {
  if (!source?.events?.length) return null;
  const arret = Date.parse(source.asOf);
  let min = Infinity,
    max = -Infinity;
  for (const event of source.events) {
    const at = Date.parse(event.occurred_at);
    if (
      event.is_test ||
      !(at <= arret && Date.parse(event.received_at) <= arret)
    )
      continue;
    min = Math.min(min, at);
    max = Math.max(max, at);
  }
  if (!Number.isFinite(min) || jourDeParis(min) > p.to) return null;
  const debut = jourDeParis(min),
    fin = [jourDeParis(max), p.to].sort()[0];
  const historique = construire(source, { from: debut, to: fin }, f);
  if (!historique.available) return null;
  const rows = historique.rows.flatMap((row) => {
    const est = row.events.find(
      (e) => e.type === "simulation_started",
    )?.establishment_id;
    return est && est !== etablissementParentTechnique ? [{ est, row }] : [];
  });
  return { debut, fin, rows, note: historique.note };
}
function parSite(obs, key, p, grain) {
  const groupes = Map.groupBy(
    obs.filter(({ row: r }) => r[key] != null),
    (r) => r.est,
  );
  const result = [];
  for (const rs of groupes.values()) {
    const dates = rs
      .map((r) => jourDeParis(r.row.started))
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
function retour(sites, offset, grain, dernierJour) {
  let observables = 0,
    revenus = 0,
    actions = 0;
  for (const s of sites) {
    const fin = bornes(s.origine + offset, grain)[1];
    if (offset > 0 && fin > dernierJour) continue;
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
