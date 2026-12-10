import assert from "node:assert/strict";
import { test } from "node:test";
import { reduceLifecycle } from "../server/journal/cycle.mjs";
import regle from "../server/journal/regle-r12.json" with { type: "json" };
import profils from "../server/reference/profils-compatibilite.json" with {
  type: "json",
};
import { at, debutDeParcours, echeance } from "./parcours-ecrits.mjs";

test("le calcul applique la règle reçue et renvoie celle qu'il applique", () => {
  const dix = reduceLifecycle(debutDeParcours(), {
    now: at(29),
    regle: { id: "R12/2", seuil_minutes: 10 },
  });
  assert.deepEqual(dix.regle, { id: "R12/2", seuil_minutes: 10 });
  assert.equal(dix.inactivityMs, 600000);
  assert.equal(dix.rows[0].status, "abandoned");
  assert.equal(dix.rows[0].closed.at, echeance(10));
  const defaut = reduceLifecycle(debutDeParcours(), { now: at(29) });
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
