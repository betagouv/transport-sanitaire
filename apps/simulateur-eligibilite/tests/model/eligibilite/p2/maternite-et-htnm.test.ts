import { describe, expect, it } from "vitest";
import { Simulation } from "../../../../core/socle/simulation";
import { model } from "../../../../front/models/eligibilite";
import {
  BRANCARD_20_KM,
  ciblesDe,
  EXAMEN,
  MATERNITE,
  posees,
} from "./reponses-de-la-branche";
import {
  faits,
  issue,
  posee,
  type Reponses,
} from "./reponses-de-la-permission";

describe("la maternité et un HTNM cochés ensemble", () => {
  it("se cochent ensemble : plus d'incompatibilité", () => {
    expect(
      situations(EXAMEN_ET_HTNM)?.incompatiblePossibleAnswers ?? [],
    ).toEqual([]);
  });

  it.each<[string, Reponses]>([
    ["l'examen", EXAMEN_ET_HTNM],
    [
      "l'hébergement",
      { ...MATERNITE, "Q2.2.1": ["15_HEBERGEMENT_MATERNITE", "5_HTNM"] },
    ],
  ])(
    "avec %s, demandent le déplacement évalué, sans décider avant",
    (_, reponses) => {
      expect(trajet(reponses)).toBeDefined();
      expect(faits(reponses).fait_htnm_hors_maternite.value).toBeUndefined();
      expect(issue(reponses) ?? null).toBeNull();
    },
  );

  it("le déplacement de la maternité écarte le HTNM, et qualifie le dispositif", () => {
    const maternite = avec("1_ENGAGEMENT_MATERNITE");
    expect(faits(maternite).fait_htnm_hors_maternite.value).toBe(false);
    expect(posees(maternite)).toContain("Q2.14.eloignement");
  });

  it("le déplacement du HTNM écarte le dispositif, sans le qualifier", () => {
    const htnm = avec("2_HTNM_HORS_MATERNITE");
    expect([
      faits(htnm).fait_htnm_hors_maternite.value,
      faits(htnm).fait_dap_maternite.value,
    ]).toEqual([true, false]);
    expect(posees(htnm)).not.toContain("Q2.14.eloignement");
  });

  it("deux déplacements bloquent, et proposent une nouvelle simulation", () => {
    const question = trajet(EXAMEN_ET_HTNM);
    expect(
      question?.kind === "single choice"
        ? question.possibleAnswers.find(
            ({ value }) => value === "3_DEUX_TRAJETS",
          )?.blocks
        : undefined,
    ).toBe("Ces deux déplacements nécessitent deux simulations distinctes.");
    expect(question?.offersRestartOn("3_DEUX_TRAJETS")).toBe(true);
    expect(question?.offersRestartOn("1_ENGAGEMENT_MATERNITE")).toBe(false);
  });
});

describe("le couple de lieux du HTNM", () => {
  const poseesDuParcours = (reponses: Reponses) => {
    const simulation = Simulation.resume(model.core, reponses);
    return simulation
      .pages()
      .flatMap((page) => simulation.questionsOn(page).map(({ id }) => id));
  };

  it("ne se demande pas tant que le déplacement HTNM n'est pas qualifié", () => {
    expect(poseesDuParcours(EXAMEN_ET_HTNM)).not.toContain("Q2.2.1.htnm");
  });

  it("se demande quand le déplacement évalué est le HTNM hors maternité", () => {
    expect(
      poseesDuParcours({
        ...EXAMEN_ET_HTNM,
        "Q2.14.trajet": "2_HTNM_HORS_MATERNITE",
      }),
    ).toContain("Q2.2.1.htnm");
  });

  it("ne demande plus le couple une fois qu'il est établi", () => {
    expect(
      ciblesDe({
        ...EXAMEN,
        "Q2.2.1": ["5_HTNM"],
        "Q2.2.1.htnm": "1_DOMICILE_HEBERGEMENT",
      }).cible_htnm_couple_a_preciser.value,
    ).toBe(false);
  });

  it("se demande pour un ancien dossier qui n'a pas de couple", () => {
    expect(poseesDuParcours({ ...EXAMEN, "Q2.2.1": ["5_HTNM"] })).toContain(
      "Q2.2.1.htnm",
    );
  });

  it.each([
    ["1_DOMICILE_HEBERGEMENT", "domicile_hebergement"],
    ["2_HEBERGEMENT_SOINS", "hebergement_soins"],
    ["3_AUTRE", "autre"],
  ] as const)("la réponse %s établit le couple %s", (reponse, couple) => {
    expect(
      faits({
        ...EXAMEN,
        "Q2.2.1": ["5_HTNM"],
        "Q2.2.1.htnm": reponse,
      }).fait_htnm_couple_lieux.value,
    ).toBe(couple);
  });

  it("sans réponse, le couple reste omis", () => {
    expect(
      faits({ ...EXAMEN, "Q2.2.1": ["5_HTNM"] }).fait_htnm_couple_lieux.value,
    ).toBeUndefined();
  });

  it("corriger le couple recalcule R2 et garde les faits indépendants", () => {
    const htnm: Reponses = {
      ...BRANCARD_20_KM,
      "Q2.2.1": ["5_HTNM"],
      "Q2.2.1.htnm": "1_DOMICILE_HEBERGEMENT",
    };
    expect(ciblesDe(htnm).cible_issue_id.value).toBe("ISSUE_PMT");
    const corrige: Reponses = {
      ...htnm,
      "Q2.2.1.htnm": "2_HEBERGEMENT_SOINS",
    };
    expect(ciblesDe(corrige).cible_issue_id.value).toBe("ISSUE_ETABLISSEMENT");
    expect(faits(corrige).fait_critere_brancard.value).toBe(true);
  });
});

describe("le déplacement évalué ne se demande pas", () => {
  it.each<[string, Reponses]>([
    ["pour la maternité seule", EXAMEN],
    ["pour un HTNM seul", { ...EXAMEN, "Q2.2.1": ["5_HTNM"] }],
  ])("%s", (_, reponses) => {
    expect(trajet(reponses)).toBeUndefined();
  });
});

const EXAMEN_ET_HTNM: Reponses = {
  ...EXAMEN,
  "Q2.2.1": ["14_EXAMEN_MATERNITE", "5_HTNM"],
};

const avec = (deplacement: Reponses["Q2.14.trajet"]): Reponses => ({
  ...EXAMEN_ET_HTNM,
  "Q2.14.trajet": deplacement,
});

const trajet = (reponses: Reponses) =>
  posee("P2/contextes-situations", "Q2.14.trajet", reponses);

const situations = (reponses: Reponses) => {
  const question = posee("P2/contextes-situations", "Q2.2.1", reponses);
  return question?.kind === "multiple choice" ? question : undefined;
};
