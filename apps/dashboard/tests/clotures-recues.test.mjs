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
