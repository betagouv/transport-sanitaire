import { construire } from "../server/journal/cohorte.mjs";

const debut = Date.parse("2026-06-30T10:00:00.000Z");

export const at = (minutes) => new Date(debut + minutes * 60000).toISOString();
export const asOf = at(2880);
export const juin = { from: "2026-06-30", to: "2026-06-30" };
export const juillet = { from: "2026-07-01", to: "2026-07-01" };

export function evenements(simulation_id, lignes) {
  return lignes.map(([minutes, type, champs = {}], index) => ({
    event_id: `${simulation_id}:${index + 1}`,
    simulation_id,
    sequence: index + 1,
    type,
    occurred_at: at(minutes),
    received_at: at(minutes),
    version: "10.2.3",
    is_test: false,
    activity_origin: "user",
    ...champs,
  }));
}

export function demarrage(minutes, champs = {}) {
  return [
    minutes,
    "simulation_started",
    { screen: "P0", model_version: "10.2.3", ...champs },
  ];
}

export function p1(minutes) {
  return [minutes, "phase_entered", { screen: "P1" }];
}

export function intention(minutes, intent = "eligibilite_seule") {
  return [minutes, "intent_selected", { intent }];
}

export function resultat(minutes, champs = {}) {
  return [
    minutes,
    "result_displayed",
    {
      screen: "R2",
      revision: "r1",
      can_complete: true,
      issue: "ISSUE_PMT",
      support: "S3138g",
      transport_composition: "not_applicable",
      ...champs,
    },
  ];
}

export function documentAffiche(minutes, champs = {}) {
  return [
    minutes,
    "document_displayed",
    {
      screen: "R3",
      revision: "r1",
      document_revision: "dr1",
      document_id: "doc1",
      support: "S3138g",
      transport_composition: "not_applicable",
      ...champs,
    },
  ];
}

export function cohorte(events, period, filters = {}) {
  return construire({ events, asOf }, period, filters);
}

export function cellule(objet, cle) {
  return objet.metrics.find((metric) => metric.key === cle).cell;
}

export function valeurs(objet, cles) {
  return cles.map((cle) => cellule(objet, cle).value);
}
