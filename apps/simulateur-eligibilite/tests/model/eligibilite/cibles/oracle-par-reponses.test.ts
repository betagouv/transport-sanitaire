import { describe, expect, it } from "vitest";
import { model } from "../../../../core/models/eligibilite";
import { Questionnaire } from "../../../../core/socle/questionnaire-engine";
import {
  BRANCARD_20_KM,
  ciblesDe,
  MATERNITE_ETABLIE,
  type Reponses,
} from "../p2/reponses-de-la-branche";
import { CONVOQUE } from "../p2/reponses-de-la-convocation";
import { definitif } from "../p2/reponses-du-transfert";

const LONGUE = {
  ...BRANCARD_20_KM,
  "Q2.3.1": "3_PLUS_DE_CENT_CINQUANTE_KM",
  "Q2.3.3": "2_NON",
} as const;

const SERIE = {
  ...BRANCARD_20_KM,
  "Q2.3.1": "2_PLUS_DE_CINQUANTE_KM",
  "Q2.3.3": "1_OUI",
} as const;

const CAS: readonly [ids: string, reponses: Reponses, issue: string][] = [
  ["D01 D31", BRANCARD_20_KM, "ISSUE_PMT"],
  ["D08", { ...SERIE, "Q2.3.4": "2_NON" }, "ISSUE_DAP_SANS_URGENCE"],
  ["D09", { ...SERIE, "Q2.3.4": "1_OUI" }, "ISSUE_DAP_URGENCE_ATTESTEE"],
  ["D12", { ...LONGUE, "Q2.3.4": "2_NON" }, "ISSUE_DAP_SANS_URGENCE"],
  ["D13", { ...LONGUE, "Q2.3.4": "1_OUI" }, "ISSUE_DAP_URGENCE_ATTESTEE"],
  ["D14 D45", definitif(["11_AUCUNE"]), "ISSUE_ETABLISSEMENT"],
  [
    "D18",
    {
      ...BRANCARD_20_KM,
      "Q2.2.1": ["5_HTNM"],
      "Q2.2.1.htnm": "1_DOMICILE_HEBERGEMENT",
    },
    "ISSUE_PMT",
  ],
  [
    "D19",
    { ...MATERNITE_ETABLIE, "Q2.3.4": "2_NON" },
    "ISSUE_DAP_SANS_URGENCE",
  ],
  ["D30", { ...CONVOQUE, "Q2.10": "1_CONTROLE_MEDICAL" }, "ISSUE_CONVOCATION"],
  [
    "D35",
    {
      ...LONGUE,
      "Q2.2.1.b": ["1_ATMP"],
      "Q2.3.4": "2_NON",
    },
    "ISSUE_DAP_SANS_URGENCE",
  ],
  [
    "D37",
    {
      ...LONGUE,
      "Q2.2.1.b": ["1_ATMP"],
      "Q2.3.4": "1_OUI",
    },
    "ISSUE_DAP_URGENCE_ATTESTEE",
  ],
  ["D48", { ...BRANCARD_20_KM, "Q2.2.1.b": ["7_SAMSAH"] }, "ISSUE_CAISSE"],
  [
    "D49",
    { ...BRANCARD_20_KM, "Q2.2.1.b": ["9_PENSION_MILITAIRE"] },
    "ISSUE_CAISSE",
  ],
];

const EN_ATTENTE: readonly [string, string][] = [
  ["D15", "Article 80"],
  ["D20", "Engagement maternité"],
];

describe("l'oracle de l'éditeur, par les réponses", () => {
  for (const [id, carte] of EN_ATTENTE) it.todo(`${carte} · ${id}`);

  it.each(CAS)("%s", (_ids, reponses, issue) => {
    expect(ciblesDe(reponses).cible_issue_id.value).toBe(issue);
  });
});

describe("la recette HTNM par les réponses", () => {
  it("un couple HTNM ↔ soins va à l’établissement, sans DAP", () => {
    const reponses: Reponses = {
      ...BRANCARD_20_KM,
      "Q2.2.1": ["5_HTNM"],
      "Q2.2.1.htnm": "2_HEBERGEMENT_SOINS",
    };
    expect(ciblesDe(reponses).cible_issue_id.value).toBe("ISSUE_ETABLISSEMENT");
    expect(ciblesDe(reponses).cible_reason_code.value).toBe(
      "HTNM_ETABLISSEMENT",
    );
  });

  it("un couple HTNM ↔ soins ne donne pas de DAP malgré la distance", () => {
    const reponses: Reponses = {
      ...LONGUE,
      "Q2.2.1": ["5_HTNM"],
      "Q2.2.1.htnm": "2_HEBERGEMENT_SOINS",
      "Q2.3.4": "1_OUI",
    };
    const cibles = ciblesDe(reponses);
    expect(cibles.cible_issue_id.value).toBe("ISSUE_ETABLISSEMENT");
    expect(cibles.cible_support_id.value).toBe("AUCUN");
    expect(cibles.cible_reason_code.value).toBe("HTNM_ETABLISSEMENT");
  });

  it("un autre trajet avec un motif de DAP donne la DAP", () => {
    const reponses: Reponses = {
      ...LONGUE,
      "Q2.2.1": ["5_HTNM"],
      "Q2.2.1.htnm": "3_AUTRE",
      "Q2.3.4": "2_NON",
    };
    expect(ciblesDe(reponses).cible_issue_id.value).toBe(
      "ISSUE_DAP_SANS_URGENCE",
    );
  });

  it("un autre trajet avec une réserve de caisse garde son motif réel", () => {
    const reponses: Reponses = {
      ...BRANCARD_20_KM,
      "Q2.2.1": ["5_HTNM"],
      "Q2.2.1.htnm": "3_AUTRE",
      "Q2.2.1.b": ["9_PENSION_MILITAIRE"],
    };
    expect(ciblesDe(reponses).cible_reason_code.value).toBe(
      "PENSION_MILITAIRE_ACCORD_CIRCUIT_A_QUALIFIER",
    );
  });

  it("un ancien jeu sans couple demande le couple", () => {
    const reponses: Reponses = {
      ...BRANCARD_20_KM,
      "Q2.2.1": ["5_HTNM"],
    };
    const cibles = ciblesDe(reponses);
    expect(cibles.cible_htnm_couple_a_preciser.value).toBe(true);
    expect(cibles.cible_issue_id.value).toBeNull();
  });
});

const ADULTE: Reponses = {
  "Q0.1": "1_VERIFIER",
  "Q1.1": "3_AVEC_UN_PROFESSIONNEL",
  "Q1.2": ["1_PAS_AUTONOME"],
  "Q1.3": ["7_AUCUNE"],
  "Q2.1": "1_CONSULTATION",
  "Q2.2.1": ["0_AUCUNE"],
  "Q2.2.1.b": ["0_AUCUN"],
  "Q2.3.1": "1_CINQUANTE_KM_OU_MOINS",
  "Q2.3.2": false,
};
const SERIE_ADULTE: Reponses = {
  ...ADULTE,
  "Q2.3.1": "2_PLUS_DE_CINQUANTE_KM",
  "Q2.3.3": "1_OUI",
  "Q2.3.4": "2_NON",
};
const ALD_QUALIFIANTE: Reponses = {
  ...SERIE_ADULTE,
  "Q1.3": ["2_ALD"],
  "Q1.3.b": "1_LIEN_DIRECT",
};
const SANS_SERIE: Reponses = { ...ADULTE };
const MINEUR_SERIE: Reponses = {
  ...SERIE_ADULTE,
  "Q1.3": ["8_MINEUR_SOINS_CONTINUS"],
};

const posees = (reponses: Reponses) => {
  const lues = new Questionnaire(
    Questionnaire.pagesOf(model.questionnaire),
    model.relevance,
  ).readWith(reponses);
  return lues
    .askedPages()
    .flatMap((page) => lues.questionsOn(page).map(({ id }) => id));
};

describe("le lot 8, par les réponses", () => {
  it.each([
    [
      "ALD non exonérante et série",
      SERIE_ADULTE,
      "ISSUE_DAP_SANS_URGENCE",
      "S3139h",
    ],
    ["ALD non exonérante seule", ADULTE, "ISSUE_NON_ELIGIBLE", "AUCUN"],
    [
      "ALD exonérante qualifiante et série",
      ALD_QUALIFIANTE,
      "ISSUE_PMT",
      "S3138g",
    ],
    [
      "ALD exonérante et 180 km",
      {
        ...ALD_QUALIFIANTE,
        "Q2.3.1": "3_PLUS_DE_CENT_CINQUANTE_KM",
        "Q2.3.3": "2_NON",
        "Q2.3.1.finalite": "1_OUI",
        "Q2.3.4": "2_NON",
      },
      "ISSUE_DAP_SANS_URGENCE",
      "S3139h",
    ],
    ["50 km exactement", SANS_SERIE, "ISSUE_NON_ELIGIBLE", "AUCUN"],
  ] as const)("%s", (_cas, reponses, issue, support) => {
    const rendu = ciblesDe(reponses);
    expect(rendu.cible_issue_id.value).toBe(issue);
    expect(rendu.cible_support_id.value).toBe(support);
    expect(posees(reponses)).not.toContain("Q2.2.4");
  });

  it("mineur signalé et série : Q2.2.4 n'est pas posée", () => {
    expect(posees(MINEUR_SERIE)).not.toContain("Q2.2.4");
    expect(ciblesDe(MINEUR_SERIE).cible_issue_id.value).toBe(
      "ISSUE_DAP_SANS_URGENCE",
    );
  });
});
