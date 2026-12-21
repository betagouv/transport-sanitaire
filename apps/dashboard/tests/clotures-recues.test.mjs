import assert from "node:assert/strict";
import { test } from "node:test";
import { simulationCards } from "../server/journal/cartes-de-simulation.mjs";
import { reduceLifecycle } from "../server/journal/cycle.mjs";
import {
  at,
  debutDeParcours,
  echeance,
  evenement,
  geste,
} from "./parcours-ecrits.mjs";

test("un clic au même instant qu'une clôture d'inactivité reçue ne change aucun chiffre", () => {
  const events = [
    ...debutDeParcours(),
    evenement("simulation:fermeture", 5, "simulation_closed", 30, {
      closure_reason: "inactivity",
      lifecycle_version: "10.2.3",
    }),
    geste(6, 30),
  ];
  const result = reduceLifecycle(events, { now: at(45) });
  assert.equal(result.rows[0].status, "abandoned");
  assert.deepEqual(result.rows[0].closed, {
    at: echeance(30),
    reason: "inactivity",
  });
  assert.deepEqual(result.rows[0].history, []);
  assert.deepEqual(
    simulationCards(result).cards.find(({ id }) => id === "S04"),
    { id: "S04", count: 1, denominator: 1, percent: 100 },
  );
});

test("une clôture d'inactivité envoyée par le journal ne compte qu'une pause", () => {
  const events = [
    ...debutDeParcours(),
    evenement("simulation:fermeture", 5, "simulation_closed", 30, {
      closure_reason: "inactivity",
      lifecycle_version: "10.2.3",
    }),
    geste(6, 40),
  ];
  const confirmee = reduceLifecycle(events, { now: at(35) }).rows[0];
  assert.equal(confirmee.status, "abandoned");
  assert.deepEqual(confirmee.closed, {
    at: echeance(30),
    reason: "inactivity",
  });
  assert.deepEqual(confirmee.history, []);
  const reprise = reduceLifecycle(events, { now: at(45) }).rows[0];
  assert.equal(reprise.status, "in_progress");
  assert.deepEqual(reprise.history, [
    {
      at: echeance(30),
      reason: "inactivity",
      lastActivity: echeance(0),
      resumedAt: echeance(40),
      unfinished: true,
    },
  ]);
});

const RESULTAT_COMPLETABLE = {
  screen: "R2",
  revision: "r1",
  can_complete: true,
  issue: "ISSUE_PMT",
  support: "S3138g",
  transport_composition: "not_applicable",
  activity_origin: "user",
};

function parcoursAvecResultat() {
  return [
    ...debutDeParcours(),
    evenement("simulation:r2", 5, "result_displayed", 10, RESULTAT_COMPLETABLE),
  ];
}

function comptesDuDetail(cycle) {
  const { cards, abandonDetails } = simulationCards(cycle);
  const carte = (id) => cards.find((candidate) => candidate.id === id);
  return {
    detail: abandonDetails.afterResultInvalidation,
    s03: carte("S03").count,
    s04: carte("S04").count,
    s05: carte("S05").count,
    baseS05: carte("S05").denominator,
    s06: carte("S06").count,
  };
}

test("une invalidation après la clôture d’inactivité sans reprise laisse la simulation en S05", () => {
  const events = [
    ...parcoursAvecResultat(),
    evenement("simulation:invalidation", 6, "result_invalidated", 50, {
      revision: "r1",
      activity_origin: "background",
    }),
  ];
  const cycle = reduceLifecycle(events, { now: at(120) });
  assert.equal(cycle.rows[0].closed.at, echeance(40));
  assert.deepEqual(comptesDuDetail(cycle), {
    detail: 0,
    s03: 1,
    s04: 0,
    s05: 1,
    baseS05: 1,
    s06: 1,
  });
});

test("une invalidation survenue avant la clôture mais reçue après y entre", () => {
  const events = [
    ...parcoursAvecResultat(),
    evenement("simulation:invalidation", 6, "result_invalidated", 20, {
      revision: "r1",
      received_at: at(55),
    }),
  ];
  const cycle = reduceLifecycle(events, { now: at(120) });
  assert.equal(cycle.rows[0].closed.at, echeance(40));
  assert.deepEqual(comptesDuDetail(cycle), {
    detail: 1,
    s03: 1,
    s04: 0,
    s05: 0,
    baseS05: 0,
    s06: 1,
  });
});

test("une reprise après la clôture retrouve l’invalidation survenue pendant la pause", () => {
  const events = [
    ...parcoursAvecResultat(),
    evenement("simulation:invalidation", 6, "result_invalidated", 50, {
      revision: "r1",
    }),
    geste(7, 60),
  ];
  const cycle = reduceLifecycle(events, { now: at(120) });
  assert.equal(cycle.rows[0].closed.at, echeance(90));
  assert.equal(cycle.rows[0].history[0].resumedAt, echeance(60));
  assert.deepEqual(comptesDuDetail(cycle), {
    detail: 1,
    s03: 1,
    s04: 0,
    s05: 0,
    baseS05: 0,
    s06: 1,
  });
});

test("une nouvelle simulation après la clôture d’inactivité garde S05 et le détail sans reprise", () => {
  const events = [
    ...parcoursAvecResultat(),
    evenement("simulation:invalidation", 6, "result_invalidated", 50, {
      revision: "r1",
      activity_origin: "background",
    }),
    evenement("simulation:fermeture", 7, "simulation_closed", 60, {
      closure_reason: "new_simulation",
    }),
  ];
  const cycle = reduceLifecycle(events, { now: at(120) });
  assert.deepEqual(cycle.rows[0].closed, {
    at: echeance(60),
    reason: "new_simulation",
  });
  assert.deepEqual(cycle.rows[0].history, [
    {
      at: echeance(40),
      reason: "inactivity",
      lastActivity: echeance(10),
      resumedAt: null,
      unfinished: true,
    },
  ]);
  assert.deepEqual(comptesDuDetail(cycle), {
    detail: 0,
    s03: 1,
    s04: 0,
    s05: 1,
    baseS05: 1,
    s06: 1,
  });
});

test("une seconde clôture d’inactivité ne refige pas l’état invalidé", () => {
  const events = [
    ...parcoursAvecResultat(),
    evenement("simulation:invalidation", 6, "result_invalidated", 50, {
      revision: "r1",
      activity_origin: "background",
    }),
    evenement("simulation:fermeture", 7, "simulation_closed", 60, {
      closure_reason: "inactivity",
    }),
  ];
  const cycle = reduceLifecycle(events, { now: at(120) });
  assert.equal(cycle.rows[0].closed.at, echeance(60));
  assert.deepEqual(comptesDuDetail(cycle), {
    detail: 0,
    s03: 1,
    s04: 0,
    s05: 1,
    baseS05: 1,
    s06: 1,
  });
});
