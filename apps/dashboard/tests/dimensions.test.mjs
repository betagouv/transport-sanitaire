import assert from "node:assert/strict";
import { test } from "node:test";
import {
  dimensions,
  ReferentielLibelles,
} from "../server/journal/dimensions.mjs";

const events = [
  {
    type: "simulation_started",
    simulation_id: "s1",
    establishment_id: "E1",
    service_id: "S1",
    model_version: "10.2.2",
  },
  { type: "intent_selected", simulation_id: "s1", intent: "eligibilite_seule" },
  {
    type: "question_exposed",
    simulation_id: "s1",
    question_id: "Q1.1",
    screen: "P1",
    model_version: "10.2.2",
  },
  {
    type: "question_exposed",
    simulation_id: "s2",
    question_id: "Q1.1",
    screen: "P1",
    model_version: "10.2.3",
  },
  {
    type: "simulation_started",
    simulation_id: "s2",
    establishment_id: "E2",
    service_id: "S1",
    model_version: "10.2.3",
  },
  {
    type: "simulation_started",
    simulation_id: "test",
    establishment_id: "TEST",
    is_test: true,
  },
];
test("enrichit les libellés et rattache chaque service à son propre établissement", async () => {
  const demandes = [];
  const ref = simulerReferentiel(demandes);
  const [a, b] = await Promise.all([
    dimensions(events, ref),
    dimensions(events, ref),
  ]);
  assert.deepEqual(a, b);
  assert.equal(demandes.length, 3);
  assert.equal(a.establishments.length, 2);
  assert.deepEqual(
    a.establishments.find((x) => x.id === "E1"),
    { id: "E1", label: "Établissement A" },
  );
  assert.deepEqual(
    a.services.map((x) => [x.parent_id, x.id, x.label]),
    [
      ["E1", "S1", "Service E1"],
      ["E2", "S1", "Service E2"],
    ],
  );
  verifierQuestionsIntentionsChamps(a);
  await dimensions(events, ref);
  assert.equal(demandes.length, 3);
});
test("préserve les identifiants en cas d’indisponibilité du référentiel sans requête pour un jeu vide", async () => {
  let tentatives = 0;
  const ref = new ReferentielLibelles(async () => {
    tentatives++;
    throw Error("hors ligne");
  });
  await dimensions([], ref);
  assert.equal(tentatives, 0);
  const d = await dimensions(events, ref);
  assert.equal(tentatives, 3);
  assert.equal(d.services[0].label, "S1");
  assert.equal(d.establishments[0].label, "E1");
  await dimensions(events, ref);
  assert.equal(tentatives, 3);
});
test("range et trie les versions du modèle, préversion comprise", async () => {
  const evenements = ["10.2.2", "10.2.4-rc.1", "10.2.4", "10.2.3"].map(
    (model_version) => ({
      type: "simulation_started",
      simulation_id: `s-${model_version}`,
      model_version,
    }),
  );
  const d = await dimensions(evenements);
  assert.deepEqual(
    d.versions.map(({ id }) => id),
    ["10.2.2", "10.2.3", "10.2.4-rc.1", "10.2.4"],
  );
});

test("garde le nom du journal pour un établissement que le référentiel ne connaît plus", async () => {
  const supprime = [
    {
      type: "simulation_started",
      simulation_id: "s1",
      establishment_id: "E9",
      establishment_name: "CH de Voiron",
      service_id: "S9",
      service_name: "Urgences",
    },
    {
      type: "simulation_started",
      simulation_id: "s0",
      establishment_id: "E9",
      service_id: "S9",
    },
  ];
  const d = await dimensions(supprime, simulerReferentiel([]));
  assert.deepEqual(d.establishments, [{ id: "E9", label: "CH de Voiron" }]);
  assert.deepEqual(d.services, [
    { id: "S9", label: "Urgences", parent_id: "E9" },
  ]);
});

function simulerReferentiel(demandes) {
  return new ReferentielLibelles(async (url, init) => {
    demandes.push(String(url));
    assert.equal(
      url.origin,
      "https://simulateur.transportsanitaire.beta.gouv.fr",
    );
    assert.equal(init.redirect, "error");
    const id = url.searchParams.get("etabId");
    const lignes = id
      ? [{ id: "S1", libelle: `Service ${id}` }]
      : [
          { id: "E1", libelle: "Établissement A" },
          { id: "HORS", libelle: "Établissement sans parcours" },
        ];
    return Response.json(lignes);
  });
}
function verifierQuestionsIntentionsChamps(a) {
  assert.deepEqual(a.questions, [
    {
      id: "Q1.1",
      code: "Q1.1",
      label: "Concernant son déplacement, le patient :",
      phase: "P1",
      version_ids: ["10.2.2", "10.2.3"],
    },
  ]);
  assert.deepEqual(a.intentions.map((i) => i.id).sort(), [
    "eligibility",
    "unknown",
  ]);
  const champ = a.document_fields.find(
    (r) => r.id === "S3138g.prescripteur_rpps",
  );
  assert.equal(champ.label, "Prescripteur RPPS");
  assert.equal(champ.parent_id, "S3138g");
  assert.ok(
    a.document_fields.every(
      (r) => r.label && !r.label.includes("_") && !r.label.includes("."),
    ),
  );
  assert.equal(
    new Set(a.document_fields.map((r) => r.id)).size,
    a.document_fields.length,
  );
}
