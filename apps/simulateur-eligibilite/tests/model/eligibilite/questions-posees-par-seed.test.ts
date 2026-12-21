import { describe, expect, it } from "vitest";
import type { Questions } from "../../../core/models/eligibilite/questions/reponses.types";
import type { Answers } from "../../../core/socle/questionnaire-engine";
import { Simulation } from "../../../core/socle/simulation";
import { model } from "../../../front/models/eligibilite";

type Reponses = Answers<Questions>;

const posees = (simulation: Simulation) =>
  simulation
    .pages()
    .flatMap((page) => simulation.questionsOn(page).map(({ id }) => id));

const avantLeVerrou = (reponses: Reponses) =>
  posees(Simulation.resume(model.core, reponses));

const apresLeVerrou = (reponses: Reponses) =>
  posees(Simulation.resume(model.core, reponses).lock());

const P1 = ["Q0.1", "Q1.1", "Q1.2", "Q1.3"];
const LIEUX = [
  "Q3.2.categorie",
  "Q3.2.adresse",
  "Q3.3.nom",
  "Q3.3.service",
  "Q3.3.adresse",
];

const complement = (...entre: string[]) => [
  "Q3.1.2",
  ...LIEUX,
  ...entre,
  "Q3.7",
];

const DISTANCE = ["Q2.3.1", "Q2.3.2"];
const LIGNE_REGULIERE = [...DISTANCE, "Q2.3.2.terrestre"];
const PERMISSION = ["Q2.2.1", "Q2.2.1.cadre", "Q2.2.1.a", "Q2.2.1.b"];

const ATTENDU: Record<string, readonly [string[], string[]]> = {
  "issue-pmt": [
    [...P1, "Q1.3.a", "Q2.2.1", "Q2.2.1.b", ...DISTANCE],
    complement("Q3.4.a"),
  ],
  "pmt-mineur-soins-continus": [
    [...P1, "Q1.3.a", "Q2.2.1", "Q2.2.1.b", ...DISTANCE],
    complement("Q3.4.a"),
  ],
  "pmt-mineur-reconnu": [
    [...P1, "Q2.1", "Q2.2.1", "Q2.2.1.b", ...DISTANCE, "Q2.2.4"],
    [
      "Q3.1.2",
      "Q3.2.categorie",
      "Q3.2.adresse",
      "Q3.3.categorie",
      "Q3.3.adresse",
      "Q3.4.a",
    ],
  ],
  "caisse-mineur-a-verifier": [
    [...P1, "Q2.1", "Q2.2.1", "Q2.2.1.b", ...DISTANCE, "Q2.2.4"],
    [],
  ],
  "issue-dap-sans-urgence": [
    [...P1, "Q1.3.a", "Q2.2.1", "Q2.2.1.b", ...DISTANCE, "Q2.3.3", "Q2.3.4"],
    complement("Q3.4.distance", "Q3.4.a"),
  ],
  "issue-dap-urgence-attestee": [
    [...P1, "Q1.3.a", "Q2.2.1", "Q2.2.1.b", ...DISTANCE, "Q2.3.3", "Q2.3.4"],
    complement("Q3.4.distance", "Q3.4.a", "Q3.5"),
  ],
  "issue-dap-avion-ou-bateau": [
    [...P1, "Q1.3.a", "Q2.2.1", "Q2.2.1.b", ...LIGNE_REGULIERE, "Q2.3.4"],
    complement("Q3.4.a"),
  ],
  "issue-dap-trajet-mixte": [
    [...P1, "Q1.3.a", "Q2.2.1", "Q2.2.1.b", ...LIGNE_REGULIERE, "Q2.3.4"],
    complement("Q3.4.a"),
  ],
  "issue-dap-avion-ou-bateau-urgence-attestee": [
    [...P1, "Q1.3.a", "Q2.2.1", "Q2.2.1.b", ...LIGNE_REGULIERE, "Q2.3.4"],
    complement("Q3.4.a", "Q3.5"),
  ],
  "issue-s3141": [
    [...P1, "Q2.1", ...PERMISSION, ...DISTANCE, "Q2.7"].concat([
      "Q2.8.1",
      "Q2.8.2",
      "Q2.8.3",
      "Q2.8.duree_48h",
      "Q2.8.4",
      "Q2.8.5",
    ]),
    ["Q3.1.2", "Q3.2.categorie", "Q3.2.adresse", "Q3.3.categorie"].concat([
      "Q3.3.adresse",
      "Q3.7",
    ]),
  ],
  "issue-non-eligible": [
    [...P1, "Q2.1", "Q2.2.1", "Q2.2.1.b", ...DISTANCE],
    [],
  ],
  "finalite-longue-distance-oui": [
    [...P1, "Q2.1", "Q2.2.1", "Q2.2.1.b", ...DISTANCE, "Q2.3.3"].concat([
      "Q2.3.1.finalite",
      "Q2.3.4",
    ]),
    ["Q3.1.2", "Q3.2.categorie", "Q3.2.adresse", "Q3.3.categorie"].concat([
      "Q3.3.adresse",
      "Q3.4.nature",
      "Q3.4.distance",
      "Q3.4.a",
    ]),
  ],
  "finalite-longue-distance-non": [
    [...P1, "Q2.1", "Q2.2.1", "Q2.2.1.b", ...DISTANCE, "Q2.3.3"].concat([
      "Q2.3.1.finalite",
    ]),
    [],
  ],
  "issue-caisse": [
    [
      ...P1,
      "Q2.1",
      "Q2.2.1",
      "Q2.2.1.b",
      ...DISTANCE,
      "Q2.5",
      "Q2.6.a",
      "Q2.6",
    ],
    [],
  ],
  "issue-etablissement": [
    [
      ...P1,
      "Q2.1",
      "Q2.2.1",
      "Q2.2.1.b",
      ...DISTANCE,
      "Q2.5",
      "Q2.6.a",
      "Q2.6",
    ],
    [],
  ],
  "issue-permission-patient": [
    [...P1, "Q2.1", ...PERMISSION, ...DISTANCE, "Q2.7", "Q2.7.a"],
    [],
  ],
  "permission-non-confirmee": [
    ["Q0.1", "Q1.1", "Q1.3", "Q1.4", "Q2.1"].concat([
      ...PERMISSION,
      ...DISTANCE,
      "Q2.7",
      "Q2.7.a",
    ]),
    [],
  ],
  "issue-convocation": [
    [...P1, "Q2.1", "Q2.2.1", "Q2.2.1.b", ...DISTANCE, "Q2.10"],
    [],
  ],
  "issue-dap-etranger-a-examiner": [
    [
      ...P1,
      "Q1.3.a",
      "Q2.2.1",
      "Q2.2.5",
      "Q2.2.1.b",
      ...DISTANCE,
      "Q2.3.3",
      "Q2.3.4",
    ],
    complement("Q3.4.a"),
  ],
  "issue-caisse-etranger": [
    [...P1, "Q1.3.a", "Q2.2.1", "Q2.2.5", "Q2.2.1.b", ...DISTANCE],
    [],
  ],
  "dap-engagement-maternite": [
    [
      "Q0.1",
      "Q1.1",
      "Q1.3",
      "Q1.4",
      "Q2.1",
      "Q2.2.1",
      "Q2.2.1.b",
      ...DISTANCE,
    ].concat(["Q2.14.eloignement", "Q2.3.4"]),
    [
      "Q3.1.2",
      "Q3.2.categorie",
      "Q3.2.adresse",
      "Q3.3.categorie",
      "Q3.3.adresse",
      "Q3.4.a",
      "Q3.8.maternite.nom",
      "Q3.8.maternite.adresse",
      "Q3.8.niveau",
    ],
  ],
  "orientation-penitentiaire": [
    ["Q0.1", "Q1.1", "Q1.3", "Q1.4", "Q2.1", "Q2.2.1", "Q2.2.1.indication"],
    ["Q3.2.adresse", "Q3.3.adresse"],
  ],
  "sejour-en-etablissement": [
    ["Q0.1", "Q1.1", "Q1.2", "Q1.3", "Q2.2.1", "Q2.2.1.cadre"].concat([
      "Q2.2.1.a",
      "Q2.2.1.b",
      "Q2.3.1",
      "Q2.3.2",
      "Q2.7",
      "Q2.6",
    ]),
    [],
  ],
  "conflit-de-lieux-certain": [
    ["Q0.1", "Q1.1", "Q1.3", "Q1.3.a", "Q1.4", "Q2.1", "Q2.2.1"].concat([
      "Q2.2.1.cadre",
      "Q2.2.1.a",
      "Q2.2.1.b",
      ...DISTANCE,
    ]),
    ["Q3.2.adresse", "Q3.3.adresse"],
  ],
  "sejour-en-had": [
    ["Q0.1", "Q1.1", "Q1.2", "Q1.3", "Q2.2.1", "Q2.2.1.cadre"].concat([
      "Q2.2.1.b",
      "Q2.3.1",
      "Q2.3.2",
      "Q2.6",
    ]),
    [],
  ],
};

const seeds = await model.core.seeds();

const EN_ATTENTE: Readonly<Record<string, string>> = {
  "issue-caisse": "Article 80",
  "dap-engagement-maternite": "Engagement maternité",
};

describe("les questions que pose chaque seed", () => {
  it("chaque seed a sa liste", () => {
    expect(seeds.map(({ id }) => id).sort()).toEqual(
      Object.keys(ATTENDU).sort(),
    );
  });

  for (const [id, carte] of Object.entries(EN_ATTENTE))
    it.todo(`${carte} · les questions que pose la seed ${id}`);

  it.each(
    seeds
      .filter(({ id }) => EN_ATTENTE[id] === undefined)
      .map((seed) => [seed.id, seed] as const),
  )("%s", (id, { answers }) => {
    const [avant, apres] = ATTENDU[id] ?? [[], []];

    expect(
      avantLeVerrou(answers),
      "Une question qui apparaît ou disparaît ici change le parcours : elle se justifie par ce que montre le résultat.",
    ).toEqual(avant);
    expect(
      apresLeVerrou(answers),
      "Une question qui apparaît ou disparaît ici change le parcours : elle se justifie par ce que montre le résultat.",
    ).toEqual(apres);
  });
});
