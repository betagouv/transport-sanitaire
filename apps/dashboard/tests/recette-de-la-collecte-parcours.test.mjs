import assert from "node:assert/strict";
import { test } from "node:test";
import { reduceLifecycle } from "../server/journal/cycle.mjs";
import { etablissements } from "../server/journal/etablissements.mjs";
import { indicateurs } from "../server/journal/indicateurs.mjs";
import {
  asOf,
  at,
  cellule,
  cohorte,
  demarrage,
  evenements,
  intention,
  juillet,
  juin,
  p1,
  resultat,
} from "./recette-de-la-collecte.fixtures.mjs";

test("cas 1 : trois tentatives P0 pour une seule simulation initiée en P1", () => {
  const a = evenements("A", [demarrage(0)]);
  const b = evenements("B", [
    demarrage(1),
    p1(2),
    [3, "navigation_clicked", { screen: "P0" }],
    p1(4),
  ]);
  const c = evenements("C", [demarrage(5)]);
  const events = [...a, ...b, ...c];

  const lue = cohorte(events, juin);
  const cycle = reduceLifecycle(events, { now: asOf });
  const { values } = indicateurs(lue);

  assert.equal(lue.rows.length, 3);
  assert.equal(cycle.started, 3);
  assert.equal(values.S01.metrics[0].cell.value, 1);
  assert.deepEqual(
    lue.rows.filter((row) => row.p1At !== null).map((row) => row.id),
    ["B"],
  );
});

function journalJuinJuillet() {
  return evenements("juin-juillet", [
    demarrage(600, { establishment_id: "hopital", service_id: "service" }),
    p1(1320),
    intention(1325),
    resultat(1380),
  ]);
}

function compteEtablissements(lue, id) {
  return cellule(etablissements(lue, { block_id: id }).data, "count").value;
}

test("cas 2 : P0 en juin compte pour les établissements, P1 en juillet pour les cartes", () => {
  const events = journalJuinJuillet();
  const deJuin = cohorte(events, juin);
  const deJuillet = cohorte(events, juillet);
  const valeursJuin = indicateurs(deJuin).values;
  const valeursJuillet = indicateurs(deJuillet).values;

  assert.equal(compteEtablissements(deJuin, "A01"), 1);
  assert.equal(compteEtablissements(deJuin, "A02"), 1);
  assert.equal(compteEtablissements(deJuillet, "A01"), 0);
  assert.equal(compteEtablissements(deJuillet, "A02"), 0);
  assert.equal(valeursJuin.S01.metrics[0].cell.value, 0);
  assert.equal(valeursJuin.S03.metrics[0].cell.value, 0);
  assert.equal(valeursJuillet.S01.metrics[0].cell.value, 1);
  assert.equal(valeursJuillet.S03.metrics[0].cell.value, 1);
  assert.deepEqual(
    deJuin.rows.map((row) => row.id),
    ["juin-juillet"],
  );
  assert.deepEqual(
    deJuillet.rows.map((row) => row.id),
    ["juin-juillet"],
  );
});

function exposition(minutes, page, question) {
  return [
    minutes,
    "question_exposed",
    {
      screen: "P1",
      page_id: page,
      question_id: question,
      exposure_id: `arret:${question}`,
    },
  ];
}

function journalArret() {
  return evenements("arret", [
    demarrage(0),
    p1(1),
    intention(2),
    exposition(2.5, "P1/autonomie", "Q1.0"),
    exposition(3, "P1/transport", "Q1.1"),
    [
      4,
      "phase_boundary_displayed",
      { screen: "P1", boundary: "last", page_id: "P1/transport" },
    ],
  ]);
}

test("cas 4 : la dernière page affichée reste en cours à 29 minutes, abandonnée à 30", () => {
  const avant = reduceLifecycle(journalArret(), { now: at(32) }).rows[0];
  const apres = reduceLifecycle(journalArret(), { now: at(33) }).rows[0];

  assert.equal(avant.status, "in_progress");
  assert.equal(avant.p09Page, null);
  assert.equal(apres.status, "abandoned");
  assert.equal(apres.p09Page, "P1/transport");
  assert.equal(apres.milestones.P1_last, Date.parse(at(4)));
});
