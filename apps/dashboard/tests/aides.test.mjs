import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { aideDuBloc } from "../aides.js";
import { helpMarkup } from "../fiches-indicateurs.js";
import { lignesDePage } from "../presentation.js";

const catalogue = JSON.parse(
  await readFile(new URL("../mesures.json", import.meta.url), "utf8"),
);
const def = (id) => catalogue.find((d) => d.id === id);
const cellule = (value) => ({ value });
const mesures = (nombres) =>
  Object.entries(nombres).map(([key, value]) => ({
    key,
    cell: cellule(value),
  }));

test("couvre les 52 aides avec leurs rubriques, même sans données observables", () => {
  let total = 0;
  for (const id of Object.values(lignesDePage).flat(2)) {
    if (def(id).kind === "series") continue;
    for (const screen of id === "V07" ? ["R2", "R3"] : [undefined]) {
      const aide = aideDuBloc(def(id), null, { screen });
      assert.equal(
        aide.example,
        "Aucune donnée observable sur cette sélection.",
      );
      for (const champ of ["definition", "value", "formula", "interpretation"])
        assert.ok(aide[champ], id + " " + champ);
      assert.match(
        helpMarkup(aide),
        /Explication de la valeur du KPI :[\s\S]+Formule :[\s\S]+Interprétation[\s\S]+Exemple de lecture :/,
      );
      if (def(id).kind === "table") {
        assert.equal(aide.states.length, 5);
        assert.ok(
          aide.columns.every(([nom, description]) => nom && description),
        );
      }
      total++;
    }
  }
  assert.equal(total, 52);
});

test("lit les effectifs de la sélection, la base nulle et les durées en minutes", () => {
  const exemple = (id, nombres, options) =>
    aideDuBloc(def(id), { metrics: mesures(nombres) }, options).example;
  assert.equal(
    exemple("S01", { count: 8, services: 3 }),
    "8 simulations ont été initiées par 3 services sur la période.",
  );
  assert.match(
    exemple("S03", { count: 6, denominator: 8 }),
    /6 simulations sur 8 initiées, soit 75 %/,
  );
  assert.equal(
    exemple("A01", { count: 1, denominator: 2 }),
    "1 établissement sur 2, soit 50 %, a accédé à l’écran d’entrée P0.",
  );
  assert.match(
    exemple("ID11", { count: 0, denominator: 0 }),
    /Aucune fiche avec une action disponible/,
  );
  assert.match(
    exemple("K03", { seconds: 150, denominator: 4 }),
    /4 simulations mesurées a atteint R3 en 2,5 minutes/,
  );
  assert.match(
    exemple("P06", { count: 0, denominator: 0 }, { intention: "eligibility" }),
    /Non applicable à l’intention sélectionnée/,
  );
});

test("distingue les deux bases des véhicules et les colonnes du regroupement", () => {
  const item = (label, n, p) => ({
    label,
    count: cellule(n),
    share: cellule(p),
  });
  const data = {
    eligibility_items: [item("Ambulance", 3, 75)],
    items: [item("VP/TC", 1, 100)],
  };
  assert.match(
    aideDuBloc(def("V07"), data, { screen: "R2" }).example,
    /Ambulance représente 3 simulations, soit 75 %/,
  );
  assert.match(
    aideDuBloc(def("V07"), data, { screen: "R3" }).example,
    /Véhicule personnel ou transports en commun représente 1 simulations, soit 100 %/,
  );
  const ligne = {
    dimensions: [{ key: "establishment", label: "Centre A" }],
    metrics: mesures({ r2: 4, favorable: 3, non: 1 }),
  };
  const aide = aideDuBloc(
    def("A16"),
    { rows: [ligne] },
    { local_filters: { group_by_service: false } },
  );
  assert.equal(aide.columns.length, 4);
  assert.match(
    aide.example,
    /Centre A compte 4 simulations avec résultat R2 : 3 éligibles \(75 %\) et 1 non éligibles \(25 %\)/,
  );
  assert.ok(!helpMarkup({ ...aide, example: "<img src=x>" }).includes("<img"));
});
