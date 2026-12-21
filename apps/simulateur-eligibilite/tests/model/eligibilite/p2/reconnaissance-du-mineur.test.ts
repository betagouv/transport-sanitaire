import { describe, expect, it } from "vitest";
import { model } from "../../../../core/models/eligibilite";
import type { Cibles } from "../../../../core/models/eligibilite/cibles/noms.constants";
import type { Faits } from "../../../../core/models/eligibilite/faits/noms.constants";
import type { Questions } from "../../../../core/models/eligibilite/questions/reponses.types";
import {
  type Answers,
  Questionnaire,
} from "../../../../core/socle/questionnaire-engine";
import {
  EstablishAPreconisation,
  Simulation,
} from "../../../../core/socle/simulation";
import { model as frontModel } from "../../../../front/models/eligibilite";

type Reponses = Answers<Questions>;

const pages = Questionnaire.pagesOf(model.questionnaire);
const pageDe = (id: string) => {
  const page = pages.find((candidate) => candidate.id === id);
  if (page === undefined) throw new Error(`Page inconnue : ${id}`);
  return page;
};

const LIRE = (reponses: Reponses) =>
  new Questionnaire(pages, model.relevance).readWith(reponses);

const posees = (reponses: Reponses) => {
  const lues = LIRE(reponses);
  return lues
    .askedPages()
    .flatMap((page) => lues.questionsOn(page).map(({ id }) => id));
};

const faits = (reponses: Reponses) =>
  new EstablishAPreconisation(model).execute(reponses).faits as Faits;

const cibles = (reponses: Reponses) =>
  new EstablishAPreconisation(model).execute(reponses).cibles as Cibles;

const valideeAvec = (
  reponses: Reponses,
  idDePage: string,
  changees: Reponses,
) => {
  const page = pageDe(idDePage);
  const brouillon = Object.fromEntries(
    page.questions.flatMap((question) => {
      const reponse = reponses[question.id as keyof Questions];
      return reponse === undefined ? [] : [[question.id, reponse]];
    }),
  );
  return LIRE(reponses).commit(page, { ...brouillon, ...changees });
};

const MINEUR: Reponses = {
  "Q0.1": "1_VERIFIER",
  "Q1.1": "3_AVEC_UN_PROFESSIONNEL",
  "Q1.2": ["1_PAS_AUTONOME"],
  "Q1.3": ["8_MINEUR_SOINS_CONTINUS"],
  "Q2.1": "1_CONSULTATION",
  "Q2.2.1": ["0_AUCUNE"],
  "Q2.2.1.b": ["0_AUCUN"],
  "Q2.3.1": "1_CINQUANTE_KM_OU_MOINS",
  "Q2.3.2": false,
};

const CHAMP_LIBELLE =
  "Le service médical de l’Assurance Maladie a-t-il reconnu que cet enfant a besoin de soins continus pendant plus de six mois ?";
const AIDE =
  "Vous pouvez notamment vérifier la décision sur la notification adressée à la famille par la caisse d’assurance maladie.";
const LIBELLE_CASE8 =
  "Le patient a moins de 18 ans et ce déplacement est lié à des soins continus dont la durée totale prévue dépasse six mois.";

describe("la case 8 de Q1.3", () => {
  it("porte le libellé validé et reste proposée quand l'âge est inconnu", () => {
    const lues = LIRE({
      "Q0.1": "1_VERIFIER",
      "Q1.1": "3_AVEC_UN_PROFESSIONNEL",
      "Q1.2": ["1_PAS_AUTONOME"],
    });
    const question = lues
      .questionsOn(pageDe("P1/3"))
      .find(({ id }) => id === "Q1.3");
    const case8 =
      question?.kind === "multiple choice"
        ? question.possibleAnswers.find(
            ({ value }) => value === "8_MINEUR_SOINS_CONTINUS",
          )
        : undefined;

    expect(case8?.label).toBe(LIBELLE_CASE8);
    expect(
      lues
        .askedPages()
        .flatMap((page) => lues.questionsOn(page).map(({ label }) => label))
        .filter((label) => /âge/i.test(label)),
    ).toEqual([]);
  });

  it("cochée seule, n'établit aucune reconnaissance", () => {
    const etabli = faits(MINEUR);

    expect(etabli.fait_mineur_soins_prolonges_reconnus.value).toBeUndefined();
    expect(etabli.fait_mineur_soins_prolonges_a_verifier.value).toBeUndefined();
    expect(cibles(MINEUR).cible_mineur_ald_non_exonerante_reconnue.value).toBe(
      undefined,
    );
  });
});

describe("Q2.2.4, la reconnaissance du service médical", () => {
  it("garde son libellé, son aide, ses trois choix et aucune présélection", () => {
    const simulation = Simulation.resume(frontModel.core, MINEUR);
    const question = simulation
      .questionsOn(simulation.page)
      .find(({ id }) => id === "Q2.2.4");

    expect(simulation.page.id).toBe("P2/reconnaissance-du-mineur");
    expect(question?.label).toBe(CHAMP_LIBELLE);
    expect(question?.hint).toBe(AIDE);
    expect(question?.optional).toBe(false);
    expect(
      question?.kind === "single choice"
        ? question.possibleAnswers.map(({ value, label }) => [value, label])
        : [],
    ).toEqual([
      ["1_OUI", "Oui, j’ai pu vérifier que l’avis est favorable."],
      [
        "2_NON",
        "Non, aucune demande n’a été faite ou le service médical a rendu un avis défavorable.",
      ],
      [
        "3_A_VERIFIER",
        "La demande est en cours ou je ne peux pas vérifier la décision.",
      ],
    ]);
    expect(question?.isAnsweredBy(undefined)).toBe(false);
  });

  it.each([
    [
      "sans la case 8",
      {
        ...MINEUR,
        "Q1.3": ["7_AUCUNE"],
        "Q1.4": "1_VEHICULE_PERSONNEL",
        "Q2.2.4": "1_OUI",
      },
    ],
    [
      "sans déficience",
      {
        ...MINEUR,
        "Q1.1": "3_AVEC_UN_PROFESSIONNEL",
        "Q1.2": [],
        "Q2.2.4": "1_OUI",
      },
    ],
    ["avec un patient seul", { ...MINEUR, "Q1.1": "1_SEUL" }],
  ] as const)("n'est jamais posée %s", (_cas, reponses) => {
    expect(posees(reponses as Reponses)).not.toContain("Q2.2.4");
  });

  it("se pose en dernier, une fois, pour un motif seul plausible", () => {
    const ids = posees(MINEUR);

    expect(ids.filter((id) => id === "Q2.2.4")).toEqual(["Q2.2.4"]);
    expect(ids.at(-1)).toBe("Q2.2.4");
  });

  it.each([
    ["le brancard", { ...MINEUR, "Q1.2": ["8_BRANCARDAGE"] }, "ISSUE_PMT"],
    [
      "l'hospitalisation",
      {
        ...MINEUR,
        "Q2.1": "8_HOSPITALISATION",
        "Q2.1.g": "1_ENTREE",
        "Q2.13.depart": "1_DOMICILE",
      },
      "ISSUE_PMT",
    ],
    [
      "la série qualifiante",
      {
        ...MINEUR,
        "Q2.3.1": "2_PLUS_DE_CINQUANTE_KM",
        "Q2.3.3": "1_OUI",
        "Q2.3.4": "2_NON",
      },
      "ISSUE_DAP_SANS_URGENCE",
    ],
  ] as const)(
    "n'est pas posée quand un autre motif suffit : %s",
    (_cas, reponses, issue) => {
      const r = reponses as Reponses;
      expect(posees(r)).not.toContain("Q2.2.4");
      expect(cibles(r).cible_issue_id.value).toBe(issue);
    },
  );

  it.each([
    [
      "1_OUI",
      {
        reconnus: true,
        aVerifier: false,
        issue: "ISSUE_PMT",
        support: "S3138g",
      },
    ],
    [
      "2_NON",
      {
        reconnus: false,
        aVerifier: false,
        issue: "ISSUE_NON_ELIGIBLE",
        support: "AUCUN",
      },
    ],
    [
      "3_A_VERIFIER",
      {
        reconnus: undefined,
        aVerifier: true,
        issue: "ISSUE_CAISSE",
        support: "AUCUN",
      },
    ],
  ] as const)(
    "la réponse %s donne ses faits et son issue",
    (choix, attendu) => {
      const reponses: Reponses = { ...MINEUR, "Q2.2.4": choix };
      const etabli = faits(reponses);
      const rendu = cibles(reponses);

      expect(etabli.fait_mineur_soins_prolonges_reconnus.value).toBe(
        attendu.reconnus,
      );
      expect(etabli.fait_mineur_soins_prolonges_a_verifier.value).toBe(
        attendu.aVerifier,
      );
      expect(rendu.cible_issue_id.value).toBe(attendu.issue);
      expect(rendu.cible_support_id.value).toBe(attendu.support);
    },
  );

  it("une réponse 3 donne le motif de la caisse du mineur", () => {
    expect(
      cibles({ ...MINEUR, "Q2.2.4": "3_A_VERIFIER" }).cible_reason_code.value,
    ).toBe("MINEUR_RECONNAISSANCE_NON_VERIFIABLE");
  });
});

describe("Q2.2.4 sans réponse, retour et nouvelle simulation", () => {
  it("laisse P2 incomplète tant que Q2.2.4 attend", () => {
    expect(faits(MINEUR).fait_p2_complete.value).toBeUndefined();
    expect(faits({ ...MINEUR, "Q2.2.4": "1_OUI" }).fait_p2_complete.value).toBe(
      true,
    );
  });

  it("un retour en P1 qui change la case 8 efface la réponse, puis la repose vierge", () => {
    const repondu: Reponses = { ...MINEUR, "Q2.2.4": "1_OUI" };
    const sansCase8 = valideeAvec(repondu, "P1/3", {
      "Q1.3": ["7_AUCUNE"],
    });
    const deNouveau = {
      ...sansCase8,
      "Q1.3": ["8_MINEUR_SOINS_CONTINUS"],
    } as Reponses;

    expect(sansCase8).not.toHaveProperty("Q2.2.4");
    expect(posees(sansCase8)).not.toContain("Q2.2.4");
    expect(posees(deNouveau)).toContain("Q2.2.4");
    expect(deNouveau).not.toHaveProperty("Q2.2.4");
    expect(LIRE(deNouveau).validated.toJSON()).not.toHaveProperty("Q2.2.4");
  });

  it("un changement de Q1.1 ou Q1.2 efface aussi la réponse", () => {
    const repondu: Reponses = { ...MINEUR, "Q2.2.4": "1_OUI" };

    expect(
      valideeAvec(repondu, "P1/1", { "Q1.1": "2_AVEC_UN_PROCHE" }),
    ).not.toHaveProperty("Q2.2.4");
    expect(
      valideeAvec(repondu, "P1/2", { "Q1.2": ["5_RISQUE_DE_MALAISE"] }),
    ).not.toHaveProperty("Q2.2.4");
  });

  it("une nouvelle simulation ne garde aucune réponse de Q2.2.4", () => {
    const nouvelle = Simulation.start(frontModel.core);

    expect(nouvelle.answers).toEqual({});
    expect(posees({})).not.toContain("Q2.2.4");
  });
});
