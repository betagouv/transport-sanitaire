import assert from "node:assert/strict";
import { test } from "node:test";
import { reduceLifecycle } from "../server/journal/cycle.mjs";

const debut = Date.parse("2026-01-01T10:00:00.000Z");
const at = (minutes) => new Date(debut + minutes * 60000).toISOString();
const echeance = (minutes) => debut + minutes * 60000;

function evenement(id, sequence, type, minutes, options = {}) {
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

function debutDeParcours({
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

function geste(sequence, minutes, options = {}) {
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

function temoinDeLoic() {
  return [...debutDeParcours(), geste(5, 40)];
}

test("le témoin de 10 h 40 garde la clôture de 10 h 30 reprise, puis compte un seul abandon", () => {
  const events = temoinDeLoic();
  const a29 = reduceLifecycle(events, { now: at(29) });
  assert.equal(a29.rows[0].status, "in_progress");
  assert.equal(a29.rows[0].closed, null);
  const a30 = reduceLifecycle(events, { now: at(30) });
  assert.equal(a30.rows[0].status, "abandoned");
  assert.deepEqual(a30.rows[0].closed, {
    at: echeance(30),
    reason: "inactivity",
  });
  assert.deepEqual(a30.rows[0].history, []);
  const a45 = reduceLifecycle(events, { now: at(45) });
  assert.equal(a45.rows[0].status, "in_progress");
  assert.equal(a45.rows[0].closed, null);
  assert.deepEqual(a45.rows[0].history, [
    {
      at: echeance(30),
      reason: "inactivity",
      lastActivity: echeance(0),
      resumedAt: echeance(40),
      unfinished: true,
    },
  ]);
  const a70 = reduceLifecycle(events, { now: at(70) });
  assert.equal(a70.abandoned, 1);
  assert.equal(a70.successful, 0);
  assert.deepEqual(a70.rows[0].closed, {
    at: echeance(70),
    reason: "inactivity",
  });
  assert.equal(a70.rows[0].history.length, 1);
});

test("un événement de l'app seule ne rouvre pas une clôture d'inactivité", () => {
  const events = [
    ...debutDeParcours(),
    evenement(
      "simulation:telechargement",
      5,
      "document_download_succeeded",
      40,
      {
        revision: "r1",
        document_revision: "dr1",
        document_id: "d1",
        activity_origin: "background",
      },
    ),
  ];
  const { rows } = reduceLifecycle(events, { now: at(45) });
  assert.equal(rows[0].status, "abandoned");
  assert.equal(rows[0].closed.at, echeance(30));
  assert.deepEqual(rows[0].history, []);
});

test("un événement ancien reçu tard ne rouvre pas une clôture d'inactivité", () => {
  const ancien = {
    ...geste(5, 0),
    received_at: at(45),
  };
  const events = [...debutDeParcours(), ancien];
  const { rows } = reduceLifecycle(events, { now: at(60) });
  assert.equal(rows[0].status, "abandoned");
  assert.equal(rows[0].closed.at, echeance(30));
  assert.deepEqual(rows[0].history, []);
});

test("le journal lu deux fois donne le même résultat et compte ses doublons", () => {
  const events = temoinDeLoic();
  const une = reduceLifecycle(events, { now: at(70) });
  const deux = reduceLifecycle([...events, ...events], { now: at(70) });
  assert.equal(deux.duplicatesRemoved, events.length);
  assert.deepEqual(deux.rows[0].closed, une.rows[0].closed);
  assert.deepEqual(deux.rows[0].history, une.rows[0].history);
});

test("un geste pile à l'échéance rouvre la simulation", () => {
  const events = [...debutDeParcours(), geste(5, 30)];
  const { rows } = reduceLifecycle(events, { now: at(45) });
  assert.equal(rows[0].status, "in_progress");
  assert.equal(rows[0].closed, null);
  assert.deepEqual(rows[0].history, [
    {
      at: echeance(30),
      reason: "inactivity",
      lastActivity: echeance(0),
      resumedAt: echeance(30),
      unfinished: true,
    },
  ]);
});

test("une nouvelle simulation après l'échéance garde la clôture d'inactivité, sans reprise", () => {
  const events = [
    ...debutDeParcours(),
    evenement("simulation:nouvelle", 5, "simulation_closed", 60, {
      closure_reason: "new_simulation",
      lifecycle_version: "10.2.3",
    }),
    evenement("autre:depart", 1, "simulation_started", 60, {
      simulation: "autre",
      activity_origin: "user",
    }),
    {
      ...geste(6, 20),
      received_at: at(90),
    },
  ];
  const result = reduceLifecycle(events, { now: at(120) });
  const ancienne = result.rows.find(({ id }) => id === "simulation");
  assert.equal(ancienne.status, "abandoned");
  assert.deepEqual(ancienne.closed, {
    at: echeance(60),
    reason: "new_simulation",
  });
  assert.deepEqual(ancienne.history, [
    {
      at: echeance(50),
      reason: "inactivity",
      lastActivity: echeance(20),
      resumedAt: null,
      unfinished: true,
    },
  ]);
});

test("un succès reste un succès après une clôture d'inactivité", () => {
  const events = [
    evenement("simulation:depart", 1, "simulation_started", 0, {
      activity_origin: "user",
    }),
    evenement("simulation:intention", 2, "intent_selected", 0, {
      intent: "eligibilite_seule",
      activity_origin: "user",
    }),
    evenement("simulation:r2", 3, "result_displayed", 10, {
      revision: "r1",
      can_complete: true,
      issue: "ISSUE_PMT",
      support: "S3138g",
      transport_composition: "not_applicable",
      activity_origin: "user",
    }),
  ];
  const clos = reduceLifecycle(events, { now: at(45) }).rows[0];
  assert.equal(clos.status, "success");
  assert.equal(clos.closed.at, echeance(40));
  assert.deepEqual(clos.history, []);
  const repris = reduceLifecycle(
    [
      ...events,
      evenement("simulation:avis", 4, "feedback_clicked", 40, {
        exposure_id: "simulation:v1:avis",
        screen: "R2",
        revision: "r1",
        activity_origin: "user",
      }),
    ],
    { now: at(45) },
  ).rows[0];
  assert.equal(repris.status, "success");
  assert.equal(repris.history[0].unfinished, false);
});

test("deux pauses reprises puis une clôture gardent deux entrées d'historique", () => {
  const events = [...debutDeParcours(), geste(5, 40), geste(6, 80)];
  const { rows } = reduceLifecycle(events, { now: at(120) });
  assert.equal(rows[0].status, "abandoned");
  assert.deepEqual(rows[0].closed, {
    at: echeance(110),
    reason: "inactivity",
  });
  assert.deepEqual(
    rows[0].history.map(({ at: instant, resumedAt }) => [instant, resumedAt]),
    [
      [echeance(30), echeance(40)],
      [echeance(70), echeance(80)],
    ],
  );
});

test("une activité arrivée tard ne rouvre pas une simulation close : seule occurred_at pilote l'activité", () => {
  const events = [
    evenement("depart", 1, "simulation_started", 0),
    evenement("clic", 2, "navigation_clicked", 10, {
      activity_origin: "user",
    }),
    evenement("fin", 3, "simulation_closed", 40, {
      closure_reason: "inactivity",
    }),
    {
      ...evenement("tardif", 4, "navigation_clicked", 20, {
        activity_origin: "user",
      }),
      received_at: at(100),
    },
  ];
  const { rows } = reduceLifecycle(events, { now: at(120) });
  assert.equal(rows[0].closed.reason, "inactivity");
  assert.equal(rows[0].closed.at, echeance(40));
  assert.deepEqual(rows[0].history, []);
});
