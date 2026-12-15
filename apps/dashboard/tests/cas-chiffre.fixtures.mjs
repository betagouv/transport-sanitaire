import { Diffusions } from "../server/journal/diffusions.mjs";

function evenement(id, sequence, type, jour, minutes, donnees) {
  const at = new Date(
    Date.parse(`${jour}T10:00:00Z`) + minutes * 60000,
  ).toISOString();
  return {
    event_id: `${id}-${sequence}`,
    simulation_id: id,
    sequence,
    type,
    version: "10.2.3",
    model_version: "10.2.3",
    activity_origin: "user",
    occurred_at: at,
    received_at: at,
    ...donnees,
  };
}

export function simulation(id, etablissement, jour, issue = null) {
  const debut = [
    evenement(id, 1, "simulation_started", jour, 0, {
      establishment_id: etablissement,
    }),
    evenement(id, 2, "phase_entered", jour, 1, { screen: "P1" }),
  ];
  if (!issue) return debut;
  return [
    ...debut,
    evenement(id, 3, "result_displayed", jour, 2, {
      revision: `${id}-r`,
      can_complete: false,
      issue,
      support: "AUCUN",
      transport_composition: "not_applicable",
    }),
  ];
}

export function sourceDuCasChiffre() {
  const events = [
    ...simulation("hopital-a-1", "hopital-a", "2026-11-18"),
    ...simulation("liberal-1", "11", "2026-11-18", "ISSUE_NON_ELIGIBLE"),
    ...simulation("assurance-maladie-1", "11", "2026-11-18"),
    ...simulation("autre-1", "11", "2026-11-18"),
  ];
  return { events, asOf: "2026-11-18T12:00:00Z" };
}

export function diffusionsDu18() {
  return new Diffusions([
    { establishment_id: "hopital-a", date: "2026-11-18" },
    { establishment_id: "hopital-b", date: "2026-11-18" },
  ]);
}
