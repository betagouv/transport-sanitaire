import assert from "node:assert/strict";
import { test } from "node:test";
import { simulationCards } from "../server/journal/cartes-de-simulation.mjs";
import { reduceLifecycle } from "../server/journal/cycle.mjs";
import { etablissements } from "../server/journal/etablissements.mjs";
import { indicateurs } from "../server/journal/indicateurs.mjs";
import { typographie } from "../server/journal/typographie.mjs";
import {
  asOf,
  at,
  cohorte,
  demarrage,
  documentAffiche,
  evenements,
  intention,
  juin,
  p1,
  resultat,
  valeurs,
} from "./recette-de-la-collecte.fixtures.mjs";

function lignesAvantInvalidation() {
  return [
    demarrage(0),
    p1(1),
    intention(2, "eligibilite_et_prescription"),
    resultat(3, { revision: "A" }),
    documentAffiche(4, {
      revision: "A",
      document_revision: "drA",
      document_id: "docA",
    }),
  ];
}

test("distingue les six clôtures dans le détail des abandons", () => {
  const [debut, entree, choix, r2, r3] = lignesAvantInvalidation();
  const invalidation = [5, "result_invalidated", { revision: "A" }];
  const documentSeul = [
    5,
    "document_invalidated",
    { revision: "A", document_revision: "drB" },
  ];
  const cas = [
    { suite: [], attendu: [0, 0, 1, 0, 0, 0] },
    { suite: [r2], attendu: [0, 1, 0, 1, 1, 1] },
    { suite: [r2, invalidation], attendu: [1, 1, 0, 0, 0, 1] },
    { suite: [r2, r3, invalidation], attendu: [1, 1, 0, 0, 0, 1] },
    { suite: [r2, r3, documentSeul], attendu: [0, 1, 0, 1, 1, 1] },
    {
      suite: [r2, invalidation, resultat(6, { revision: "B" })],
      attendu: [0, 1, 0, 1, 1, 1],
    },
  ];
  for (const { suite, attendu } of cas) {
    const journal = evenements("cloture", [debut, entree, choix, ...suite]);
    const cycle = reduceLifecycle([...journal, journal.at(-1)], { now: asOf });
    const { cards, abandonDetails } = simulationCards(cycle);
    const carte = (id) => cards.find((candidate) => candidate.id === id);
    assert.deepEqual(
      [
        abandonDetails.afterResultInvalidation,
        carte("S03").count,
        carte("S04").count,
        carte("S05").count,
        carte("S05").denominator,
        carte("S06").count,
      ],
      attendu,
    );
    assert.equal(abandonDetails.total, 1);
  }
});

function journalAvantInvalidation() {
  return evenements("revisions", lignesAvantInvalidation());
}

function journalDesRevisions() {
  return evenements("revisions", [
    ...lignesAvantInvalidation(),
    [5, "result_invalidated", { revision: "A" }],
    resultat(6, { revision: "B" }),
    [
      7,
      "document_generation_failed",
      {
        revision: "B",
        document_revision: "drB",
        document_id: "docB",
        activity_origin: "background",
      },
    ],
  ]);
}

test("cas 5 : un document A ne complète pas un R2 révision B, et l'échec ne devient pas document", () => {
  const avant = reduceLifecycle(journalAvantInvalidation(), {
    now: at(5),
  }).rows[0];
  const cycle = reduceLifecycle(journalDesRevisions(), { now: asOf });
  const [row] = cycle.rows;
  const cards = simulationCards(cycle);
  const carte = (id) => cards.cards.find((candidate) => candidate.id === id);

  assert.equal(avant.currentR2.revision, "A");
  assert.equal(avant.currentR3.document, "docA");
  assert.equal(avant.documentRevision, "drA");
  assert.equal(row.firstR2, Date.parse(at(3)));
  assert.equal(row.currentR2.revision, "B");
  assert.equal(row.currentR3, null);
  assert.equal(row.documentRevision, null);
  assert.equal(row.generationErrors, 1);
  assert.equal(carte("S03").count, 1);
  assert.equal(carte("S07").count, 0);
});

function journalDeuxImpressions() {
  const commun = {
    screen: "R2",
    revision: "r1",
    button_id: "patient_sheet_print",
    artifact_id: "fiche1",
  };
  const clic = (minutes) => [
    minutes,
    "button_clicked",
    { ...commun, exposure_id: "ex1", activity_origin: "user" },
  ];
  return evenements("impression", [
    demarrage(0),
    p1(1),
    intention(2),
    resultat(3),
    [4, "button_exposed", { ...commun, exposure_id: "ex1" }],
    [5, "button_exposed", { ...commun, exposure_id: "ex2" }],
    clic(6),
    clic(7),
  ]);
}

test("cas 7 : deux expositions d'imprimer, deux clics sur une seule", () => {
  const { values } = indicateurs(cohorte(journalDeuxImpressions(), juin));

  assert.deepEqual(
    valeurs(values.ID01, ["count", "denominator", "rate"]),
    [1, 1, 100],
  );
  assert.deepEqual(
    valeurs(values.K04, ["count", "denominator", "rate"]),
    [1, 2, 50],
  );
});

const DOCUMENT = {
  revision: "r1",
  document_revision: "dr1",
  document_id: "doc1",
  screen: "R3",
  artifact_id: "doc1",
  support: "S3138g",
  transport_composition: "not_applicable",
};

function journalDesTailles() {
  return evenements("typographie", [
    demarrage(0),
    p1(1),
    intention(2, "eligibilite_et_prescription"),
    resultat(3),
    documentAffiche(4),
    [
      5,
      "document_typography_measured",
      {
        ...DOCUMENT,
        expected_field_ids: ["S3138g.organisme", "S3138g.nombre"],
        field_measurements: [
          { field_id: "S3138g.organisme", font_size_pt: 9 },
          { field_id: "S3138g.nombre", font_size_pt: 7.5 },
        ],
      },
    ],
    [
      6,
      "button_exposed",
      { ...DOCUMENT, button_id: "document_print", exposure_id: "ex" },
    ],
    [
      7,
      "button_clicked",
      {
        ...DOCUMENT,
        button_id: "document_print",
        exposure_id: "ex",
        activity_origin: "user",
      },
    ],
  ]);
}

function classeK10(k10, id) {
  return k10.data.items.find((item) => item.id === id);
}

function champK11(k11, fieldId) {
  return k11.data.rows.find((row) =>
    row.dimensions.some((dimension) => dimension.id === fieldId),
  );
}

test("cas 8 : un document à 9 et 7,5 pt se classe entre 7 et 8, avec deux lignes champ", () => {
  const lue = cohorte(journalDesTailles(), juin);
  const k10 = typographie(lue, { block_id: "K10" });
  const k11 = typographie(lue, { block_id: "K11" });

  assert.deepEqual(
    ["count", "share"].map((cle) => classeK10(k10, "gte_7_lt_8")[cle].value),
    [1, 100],
  );
  assert.equal(
    classeK10(k10, "gte_8_lt_9").count.value +
      classeK10(k10, "gte_9").count.value +
      classeK10(k10, "lt_7").count.value,
    0,
  );
  assert.equal(k11.data.row_count, 2);
  assert.deepEqual(
    valeurs(champK11(k11, "S3138g.organisme"), ["font_size_pt", "count"]),
    [9, 1],
  );
  assert.deepEqual(
    valeurs(champK11(k11, "S3138g.nombre"), ["font_size_pt", "count"]),
    [7.5, 1],
  );
});

function journalDesServices() {
  const parcours = (id, service, avecDocument) => {
    const lignes = [
      demarrage(0, { establishment_id: "hopital", service_id: service }),
      p1(1),
      intention(2, "eligibilite_et_prescription"),
      resultat(3),
    ];
    if (avecDocument) lignes.push(documentAffiche(4));
    return evenements(id, lignes);
  };
  return [
    ...parcours("service-x", "service-x", true),
    ...Array.from({ length: 9 }, (_, i) =>
      parcours(`service-y-${i}`, "service-y", false),
    ).flat(),
  ];
}

function a09(lue, parService) {
  return etablissements(lue, {
    block_id: "A09",
    local_filters: { group_by_service: parService ?? false },
  });
}

function ligneService(rows, serviceId) {
  return rows.find((row) =>
    row.dimensions.some((dimension) => dimension.id === serviceId),
  );
}

function verifierService(rows, serviceId, attendu) {
  assert.deepEqual(
    valeurs(ligneService(rows, serviceId), ["doc", "can", "rate"]),
    attendu,
  );
}

test("cas 9 : deux services à 1 sur 1 et 0 sur 9 se regroupent à 1 sur 10", () => {
  const lue = cohorte(journalDesServices(), juin);
  const groupe = a09(lue);
  const parService = a09(lue, true);
  const filtre = cohorte(journalDesServices(), juin, {
    service_ids: [],
    service_keys: [JSON.stringify(["hopital", "service-x"])],
  });
  const filtreMasque = a09(filtre);

  assert.equal(groupe.data.rows.length, 1);
  assert.deepEqual(
    valeurs(groupe.data.rows[0], ["doc", "can", "rate"]),
    [1, 10, 10],
  );
  assert.equal(parService.data.rows.length, 2);
  verifierService(parService.data.rows, "service-x", [1, 1, 100]);
  verifierService(parService.data.rows, "service-y", [0, 9, 0]);
  assert.equal(filtreMasque.data.rows.length, 1);
  assert.deepEqual(
    valeurs(filtreMasque.data.rows[0], ["doc", "can", "rate"]),
    [1, 1, 100],
  );
});
