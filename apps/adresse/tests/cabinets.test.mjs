import assert from "node:assert/strict";
import { test } from "node:test";
import { Cabinets } from "../server/cabinets.mjs";

function annuaire() {
  const cabinets = new Cabinets();
  cabinets.lire = async (cle) =>
    cle === "lieux"
      ? [
          ["1 rue A", "21000 Dijon", 5, 47, ""],
          ["2 rue B", "44000 Nantes", -1, 47, ""],
        ]
      : [
          [1, "Lafictive", "Camille", 0, 0, 3],
          [2, "Lafictive", "Camille", 0, 0, 1],
          [3, "Lafictive", "Camille", 0, 1, 1],
          [4, "La", "Alex", 1, 1, 1],
        ];
  return cabinets;
}

test("distingue deux homonymes et les lieux d'exercice sans exposer de clé interne", async () => {
  const cabinets = annuaire();
  const choix = await cabinets.chercher("Lafictive", "cab", 0);
  assert.equal(choix.total, 3);
  assert.deepEqual(
    choix.resultats.map((r) => r.ville),
    ["21000 Dijon", "21000 Dijon", "44000 Nantes"],
  );
  assert.ok(choix.resultats.every((r) => !("id" in r)));
  assert.equal(
    (await cabinets.chercher("Lafictive Nantes", "cab", 0)).total,
    1,
  );
});

test("distingue nom exact et préfixe à deux lettres suivant le filtre", async () => {
  const cabinets = annuaire();
  assert.equal((await cabinets.chercher("L", "cab", 0)).recherche, false);
  assert.equal((await cabinets.chercher("La", "all", 0)).total, 1);
  const propositions = await cabinets.chercher("La", "cab", 0);
  assert.equal(propositions.total, 4);
  assert.equal(propositions.resultats[0].nom, "La");
  await assert.rejects(new Cabinets().chercher("La", "cab", 0));
});
