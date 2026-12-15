import assert from "node:assert/strict";
import { test } from "node:test";
import { Window } from "happy-dom";
import { draw } from "../rendu.js";
import { Diffusions } from "../server/journal/diffusions.mjs";
import { etablissements } from "../server/journal/etablissements.mjs";
import { masquerIntervallesExclus } from "../server/journal/evolution.mjs";
import { cohorteFictive, parcoursFictif } from "./adoption.fixtures.mjs";
import { diffusionsDu18 } from "./cas-chiffre.fixtures.mjs";

const parts = {
  block_id: "A12",
  grain: "day",
  metric_ids: ["A01"],
  measure: "percent",
};

function serieAffichee(data) {
  const window = new Window();
  globalThis.document = window.document;
  const host = window.document.createElement("div");
  draw(host, data, { id: "A12" });
  const affichage = {
    legende: host.querySelector(".review-chart-legend b")?.textContent,
    courbe: host.querySelector("svg.review-line") !== null,
    absence: host.querySelector(".review-empty")?.textContent,
    bulles: [...host.querySelectorAll("circle")].map((point) =>
      point.getAttribute("aria-label"),
    ),
  };
  window.close();
  return affichage;
}

function cohorteDu17Au19() {
  return cohorteFictive(
    [
      parcoursFictif("a-17", "hopital-a", "2026-11-17"),
      parcoursFictif("a-18", "hopital-a", "2026-11-18"),
    ],
    { from: "2026-11-17", to: "2026-11-19" },
  );
}

test("trace la part d’adoption et donne sa base quand la liste datée se lit", () => {
  const { data } = etablissements(cohorteDu17Au19(), parts, {
    diffusions: diffusionsDu18(),
  });
  const affichage = serieAffichee(data);
  assert.equal(affichage.legende, "1 / 2 établissements déployés · 50 %");
  assert.equal(affichage.courbe, true);
  assert.equal(affichage.absence, undefined);
  assert.deepEqual(affichage.bulles, [
    "Établissements actifs · 18 nov. · 50 % · 1 / 2 établissements déployés",
    "Établissements actifs · 19 nov. · 0 % · 0 / 2 établissements déployés",
  ]);
});

test("dit la part indisponible sans liste datée, au lieu d’effacer la courbe", () => {
  const affichage = serieAffichee(
    etablissements(cohorteDu17Au19(), parts).data,
  );
  assert.equal(affichage.legende, "1 · total déployé indisponible");
  assert.equal(
    affichage.absence,
    "Indisponible sur la période : la base du calcul manque.",
  );
});

test("dit la part non calculable quand aucun établissement n’est encore déployé, même avec un jour hors couverture", () => {
  const cohorte = cohorteFictive(
    [parcoursFictif("c-05", "hopital-c", "2026-11-05")],
    { from: "2026-11-01", to: "2026-11-12" },
  );
  const diffusions = new Diffusions([
    { establishment_id: "hopital-c", date: "2026-12-01" },
  ]);
  const horsCouverture = {
    ...cohorte,
    joursSansParcoursExploitable: new Set(["2026-11-01"]),
    joursPartiels: new Set(),
    joursObserves: new Set(),
  };
  const affichage = serieAffichee(
    masquerIntervallesExclus(
      etablissements(cohorte, parts, { diffusions }).data,
      horsCouverture,
    ),
  );
  assert.equal(
    affichage.legende,
    "0 / 0 établissements déployés · Non calculable (base nulle)",
  );
  assert.equal(
    affichage.absence,
    "Non calculable sur la période : la base est nulle à chaque intervalle observé.",
  );
});
