import assert from "node:assert/strict";
import { test } from "node:test";
import { Window } from "happy-dom";
import { draw } from "../rendu.js";
import { Diffusions } from "../server/journal/diffusions.mjs";
import { etablissements } from "../server/journal/etablissements.mjs";
import {
  cohorteDuCasChiffre,
  cohorteFictive,
  parcoursFictif,
} from "./adoption.fixtures.mjs";
import { diffusionsDu18 } from "./cas-chiffre.fixtures.mjs";

function carteAffichee(data, id) {
  const window = new Window();
  globalThis.document = window.document;
  const host = window.document.createElement("div");
  draw(host, data, { id });
  const textes = [...host.children].map((enfant) => enfant.textContent);
  window.close();
  return textes;
}

test("affiche la base et la part d’adoption quand la liste datée se lit", () => {
  const cohorte = cohorteDuCasChiffre();
  const diffusions = diffusionsDu18();
  const a01 = etablissements(cohorte, { block_id: "A01" }, { diffusions });
  assert.deepEqual(carteAffichee(a01.data, "A01"), [
    "1",
    "1 / 2 établissements déployés · 50 %",
  ]);
  const a02 = etablissements(cohorte, { block_id: "A02" }, { diffusions });
  assert.deepEqual(carteAffichee(a02.data, "A02"), [
    "0",
    "0 / 2 établissements déployés · 0 %",
  ]);
});

test("affiche une base nulle comme non calculable, pas comme un zéro observé", () => {
  const cohorte = cohorteFictive(
    [parcoursFictif("novembre", "hopital-c", "2026-11-20")],
    { from: "2026-11-15", to: "2026-11-30" },
  );
  const diffusions = new Diffusions([
    { establishment_id: "hopital-c", date: "2026-12-01" },
  ]);
  const { data } = etablissements(cohorte, { block_id: "A01" }, { diffusions });
  assert.deepEqual(carteAffichee(data, "A01"), [
    "0",
    "0 / 0 établissements déployés · Non calculable (base nulle)",
  ]);
});

test("affiche le nombre observé et le total indisponible sans liste datée", () => {
  const { data } = etablissements(cohorteDuCasChiffre(), { block_id: "A01" });
  assert.deepEqual(carteAffichee(data, "A01"), [
    "1",
    "Établissements observés · total déployé indisponible",
  ]);
});
