import assert from "node:assert/strict";
import { test } from "node:test";
import { reduceLifecycle } from "../server/journal/cycle.mjs";
import regle from "../server/journal/regle-r12.json" with { type: "json" };
import profils from "../server/reference/profils-compatibilite.json" with {
  type: "json",
};

const debut = Date.parse("2026-01-01T10:00:00.000Z");
const at = (minutes) => new Date(debut + minutes * 60000).toISOString();

function parcoursEnCours() {
  const commun = {
    simulation_id: "simulation",
    occurred_at: at(0),
    version: "10.2.3",
    activity_origin: "user",
  };
  return [
    {
      ...commun,
      event_id: "simulation:1",
      sequence: 1,
      type: "simulation_started",
    },
    {
      ...commun,
      event_id: "simulation:2",
      sequence: 2,
      type: "phase_entered",
      screen: "P1",
    },
    {
      ...commun,
      event_id: "simulation:3",
      sequence: 3,
      type: "intent_selected",
      intent: "eligibilite_et_prescription",
    },
  ];
}

test("le calcul applique la règle reçue et renvoie celle qu'il applique", () => {
  const dix = reduceLifecycle(parcoursEnCours(), {
    now: at(29),
    regle: { id: "R12/2", seuil_minutes: 10 },
  });
  assert.deepEqual(dix.regle, { id: "R12/2", seuil_minutes: 10 });
  assert.equal(dix.inactivityMs, 600000);
  assert.equal(dix.rows[0].status, "abandoned");
  assert.equal(dix.rows[0].closed.at, debut + 10 * 60000);
  const defaut = reduceLifecycle(parcoursEnCours(), { now: at(29) });
  assert.deepEqual(defaut.regle, regle);
  assert.equal(defaut.rows[0].status, "in_progress");
});

test("le seuil de R12 et les signatures d'inactivité des profils disent le même délai", () => {
  const signatures = Object.values(profils.profiles)
    .flatMap((profil) => Object.values(profil))
    .filter((signature) => signature.startsWith("inactivity-confirmed-"));
  assert.ok(signatures.length > 0);
  for (const signature of signatures) {
    const minutes = Number(
      /^inactivity-confirmed-(\d+)min-/.exec(signature)?.[1],
    );
    assert.equal(minutes, regle.seuil_minutes, signature);
  }
});
