const debut = Date.parse("2026-01-01T10:00:00.000Z");

export const at = (minutes) => new Date(debut + minutes * 60000).toISOString();
export const echeance = (minutes) => debut + minutes * 60000;

export function evenement(id, sequence, type, minutes, options = {}) {
  const { simulation = "simulation", ...extra } = options;
  return {
    event_id: id,
    simulation_id: simulation,
    sequence,
    type,
    occurred_at: at(minutes),
    version: "10.2.3",
    ...extra,
  };
}

export function debutDeParcours({
  simulation = "simulation",
  intention = "eligibilite_et_prescription",
} = {}) {
  return [
    evenement(`${simulation}:depart`, 1, "simulation_started", 0, {
      simulation,
      activity_origin: "user",
    }),
    evenement(`${simulation}:p1`, 2, "phase_entered", 0, {
      simulation,
      screen: "P1",
      activity_origin: "user",
    }),
    evenement(`${simulation}:intention`, 3, "intent_selected", 0, {
      simulation,
      intent: intention,
      activity_origin: "user",
    }),
    evenement(`${simulation}:question`, 4, "question_exposed", 0, {
      simulation,
      question_id: "Q1.1",
      page_id: "P1/identite",
      exposure_id: `${simulation}:v1:Q1.1`,
      activity_origin: "user",
    }),
  ];
}

export function geste(sequence, minutes, options = {}) {
  return evenement(
    `simulation:geste-${sequence}`,
    sequence,
    "navigation_clicked",
    minutes,
    {
      screen: "P1",
      page_id: "P1/identite",
      activity_origin: "user",
      ...options,
    },
  );
}

export function temoinDeLoic() {
  return [...debutDeParcours(), geste(5, 40)];
}
