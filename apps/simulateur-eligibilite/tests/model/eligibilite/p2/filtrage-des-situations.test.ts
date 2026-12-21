import { describe, expect, it } from "vitest";
import type { Questions } from "../../../../core/models/eligibilite/questions/reponses.types";
import {
  type Answers,
  OpenActions,
  Questionnaire,
} from "../../../../core/socle/questionnaire-engine";
import { Simulation } from "../../../../core/socle/simulation";
import { model } from "../../../../front/models/eligibilite";

type Reponses = Answers<Questions>;

const posees = (reponses: Reponses) => {
  const simulation = Simulation.resume(model.core, reponses);
  return simulation
    .pages()
    .flatMap((page) => simulation.questionsOn(page).map(({ id }) => id));
};

describe("l'arbitrage B2 : Q2.2.1 sautée avec 14 encore utile", () => {
  it("n'arrive sur aucun seed ni aucune variante de séance", async () => {
    const pages = Questionnaire.pagesOf(model.core.questionnaire);
    const pageSituations = pages.find(
      ({ id }) => id === "P2/contextes-situations",
    );
    const q221 = pageSituations?.questions.find(({ id }) => id === "Q2.2.1");
    const relevance = model.core.relevance;
    if (!pageSituations || !q221 || !relevance)
      throw new Error("Le modèle n'a pas sa pertinence ou Q2.2.1.");
    const avant = new Set(
      pages
        .slice(0, pages.indexOf(pageSituations))
        .flatMap((page) => page.questions.map(({ id }) => id)),
    );
    const utile = (reponses: Reponses) => {
      const read = new Questionnaire(pages, relevance).readWith(reponses);
      const validated = Object.fromEntries(
        Object.entries(read.validated.toJSON()).filter(([id]) => avant.has(id)),
      );
      return relevance.optionMatters(q221, "14_EXAMEN_MATERNITE", {
        validated,
        pending: [],
      });
    };
    const variantes: readonly (readonly [string, Reponses])[] = [
      ["chimiothérapie", { "Q1.3": ["3_CHIMIOTHERAPIE"] }],
      ["radiothérapie", { "Q1.3": ["4_RADIOTHERAPIE"] }],
      ["hémodialyse", { "Q1.3": ["5_DIALYSE"], "Q1.3.a": "1_OUI" }],
      [
        "les trois",
        {
          "Q1.3": ["3_CHIMIOTHERAPIE", "4_RADIOTHERAPIE", "5_DIALYSE"],
          "Q1.3.a": "1_OUI",
        },
      ],
    ];
    const seeds = await model.core.seeds();
    const parcours: readonly (readonly [string, Reponses])[] = [
      ...seeds.map((seed) => [seed.id, seed.answers as Reponses] as const),
      ...seeds.flatMap((seed) => {
        const { "Q1.3.a": _, ...sansDialyse } = seed.answers as Reponses;
        return variantes.map(
          ([nom, change]) =>
            [
              `${seed.id} · ${nom}`,
              { ...sansDialyse, ...change } as Reponses,
            ] as const,
        );
      }),
    ];
    const anomalies = parcours
      .filter(([, reponses]) => {
        const lues = posees(reponses);
        return !lues.includes("Q2.2.1") && utile(reponses);
      })
      .map(([nom]) => nom);

    expect(anomalies).toEqual([]);
  });
});

const pagesDuModele = Questionnaire.pagesOf(model.core.questionnaire);
const pageDesSituations = pagesDuModele.find(
  ({ id }) => id === "P2/contextes-situations",
);
const q221 = (reponses: Reponses) => {
  if (!pageDesSituations) throw new Error("Page des situations absente.");
  const lue = new Questionnaire(pagesDuModele, model.core.relevance).readWith(
    reponses,
  );
  const question = lue
    .questionsOn(pageDesSituations)
    .find(({ id }) => id === "Q2.2.1");
  return question?.kind === "multiple choice" ? question : undefined;
};
const offertes = (reponses: Reponses) =>
  q221(reponses)?.possibleAnswers.map(({ value }) => value) ?? [];
const revelees = (reponses: Reponses) =>
  q221(reponses)?.revealedPossibleAnswers.map(({ value }) => value) ?? [];

const CHIMIO: Reponses = {
  "Q0.1": "1_VERIFIER",
  "Q1.1": "1_SEUL",
  "Q1.3": ["3_CHIMIOTHERAPIE"],
  "Q1.4": "1_VEHICULE_PERSONNEL",
  "Q2.2.1.b": ["0_AUCUN"],
};
const SANS_SEANCE: Reponses = {
  ...CHIMIO,
  "Q1.3": ["7_AUCUNE"],
  "Q2.1": "1_CONSULTATION",
};
const HAD_DEPUIS_LE_SEJOUR: Reponses = {
  "Q0.1": "1_VERIFIER",
  "Q1.1": "3_AVEC_UN_PROFESSIONNEL",
  "Q1.2": ["1_PAS_AUTONOME"],
  "Q1.3": ["7_AUCUNE"],
  "Q2.1": "8_HOSPITALISATION",
  "Q2.1.g": "3_ADMISSION_HAD",
  "Q2.2.1": ["1_HOSPITALISATION"],
  "Q2.2.1.cadre": "1_ETABLISSEMENT",
  "Q2.2.1.a": "2_NON",
  "Q2.2.1.b": ["0_AUCUN"],
};

describe("les options de Q2.2.1 filtrées par le graphe", () => {
  it("garde 15 après une séance quand les lieux restent inconnus", () => {
    expect(offertes(CHIMIO)).toContain("15_HEBERGEMENT_MATERNITE");
    expect(revelees(CHIMIO)).toEqual(["14_EXAMEN_MATERNITE"]);
  });

  it("retire 15 sur l'admission en HAD depuis le séjour", () => {
    expect(offertes(HAD_DEPUIS_LE_SEJOUR)).not.toContain(
      "15_HEBERGEMENT_MATERNITE",
    );
  });

  it("retire 10 avec un retour établi au domicile", () => {
    expect(offertes(HAD_DEPUIS_LE_SEJOUR)).not.toContain(
      "10_RETOUR_PENITENTIAIRE",
    );
  });

  it("garde 5 après une dialyse : le couple de lieux décidera du côté", () => {
    const dialyse: Reponses = {
      ...CHIMIO,
      "Q1.3": ["5_DIALYSE"],
      "Q1.3.a": "2_AUTRE_DIALYSE",
    };

    expect(offertes(dialyse)).toContain("5_HTNM");
  });

  it.each([
    ["imagerie", "3_IMAGERIE"],
    ["sage-femme", "2_DENTISTE_OU_SAGE_FEMME"],
    ["paramédical", "5_PARAMEDICAL"],
  ] as const)("garde 14 et 15 pour un motif générique : %s", (_, motif) => {
    const reponses = { ...SANS_SEANCE, "Q2.1": motif } as Reponses;

    expect(offertes(reponses)).toEqual(
      expect.arrayContaining([
        "14_EXAMEN_MATERNITE",
        "15_HEBERGEMENT_MATERNITE",
      ]),
    );
  });

  it("recalcule les options après modification des séances ou du trajet", () => {
    expect(revelees(CHIMIO)).toContain("14_EXAMEN_MATERNITE");
    const radio: Reponses = { ...CHIMIO, "Q1.3": ["4_RADIOTHERAPIE"] };
    expect(revelees(radio)).toContain("14_EXAMEN_MATERNITE");
    expect(offertes(SANS_SEANCE)).toContain("14_EXAMEN_MATERNITE");
    const entree: Reponses = {
      ...HAD_DEPUIS_LE_SEJOUR,
      "Q2.1.g": "1_ENTREE",
    };
    expect(offertes(HAD_DEPUIS_LE_SEJOUR)).not.toContain(
      "15_HEBERGEMENT_MATERNITE",
    );
    expect(offertes(entree)).toContain("15_HEBERGEMENT_MATERNITE");
  });

  it("juge une option sans effet par le graphe, sans garde à la main", () => {
    const incoherent: Reponses = {
      "Q0.1": "1_VERIFIER",
      "Q1.1": "3_AVEC_UN_PROFESSIONNEL",
      "Q1.2": [],
      "Q1.3": ["7_AUCUNE"],
      "Q2.1": "1_CONSULTATION",
      "Q2.2.1.b": ["0_AUCUN"],
    };
    if (!pageDesSituations) throw new Error("Page des situations absente.");
    const releve = model.core.relevance;
    const declaree = pageDesSituations.questions.find(
      ({ id }) => id === "Q2.2.1",
    );
    if (!releve || !declaree) throw new Error("Pertinence ou Q2.2.1 absente.");
    const lue = new Questionnaire(pagesDuModele, releve).readWith(incoherent);
    const avant = new Set(
      pagesDuModele
        .slice(0, pagesDuModele.indexOf(pageDesSituations))
        .flatMap((page) => page.questions.map(({ id }) => id)),
    );
    const validated = Object.fromEntries(
      Object.entries(lue.validated.toJSON()).filter(([id]) => avant.has(id)),
    );

    expect(
      releve.optionMatters(declaree, "2_ETRANGER", {
        validated,
        pending: [],
      }),
    ).toBe(false);
  });

  it("garde une réponse positive encore valide", () => {
    const reponses: Reponses = {
      ...CHIMIO,
      [OpenActions.key("Q2.2.1", "Signaler un autre motif pour ce trajet")]:
        true,
      "Q2.2.1": ["14_EXAMEN_MATERNITE"],
    };
    const reponse = q221(reponses);

    expect(reponse?.offeredValues()).toContain("14_EXAMEN_MATERNITE");
    expect(
      reponse?.revealedPossibleAnswers.map(({ value }) => value),
    ).toContain("14_EXAMEN_MATERNITE");
  });
});
