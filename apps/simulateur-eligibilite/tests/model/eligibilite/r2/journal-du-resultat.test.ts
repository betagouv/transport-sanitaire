import { describe, expect, it } from "vitest";
import { SEEDS } from "../../../../core/models/eligibilite/seeds-catalogue";
import { CODES_DU_RESULTAT } from "../../../../front/models/eligibilite/codes-du-resultat";
import { luDe, type Reponses } from "../p2/reponses-de-la-permission";

function reponsesDe(id: string): Reponses {
  const seed = SEEDS.find((candidate) => candidate.id === id);
  if (!seed) throw new Error(`Seed inconnue : ${id}`);
  return seed.answers as Reponses;
}

function journalDe(id: string) {
  return journalDeReponses(reponsesDe(id));
}

function journalDeReponses(reponses: Reponses) {
  return luDe(CODES_DU_RESULTAT, reponses);
}

function compositionDe(reponses: Reponses) {
  const { transportComposition, mode } = luDe(CODES_DU_RESULTAT, reponses);
  return { transportComposition, mode };
}

const COMMUN = {
  mode: "TAP",
  transportComposition: "terrestrial_only",
} as const;
const QUALIFIE = { ...COMMUN, reasonCodes: ["MOTIF_QUALIFIE"] } as const;
const SANS_SUPPORT = {
  mode: null,
  transportComposition: "not_applicable",
  support: "AUCUN",
} as const;

describe("le journal du premier résultat, sur la seed de chaque issue", () => {
  it.todo(
    "Article 80 · le journal du premier résultat sur la seed issue-caisse (Centre 15)",
  );

  it.each([
    ["issue-pmt", { issue: "ISSUE_PMT", ...QUALIFIE, support: "S3138g" }],
    [
      "issue-dap-sans-urgence",
      {
        issue: "ISSUE_DAP_SANS_URGENCE",
        ...QUALIFIE,
        support: "S3139h",
      },
    ],
    [
      "issue-dap-urgence-attestee",
      {
        issue: "ISSUE_DAP_URGENCE_ATTESTEE",
        ...QUALIFIE,
        support: "S3139h",
      },
    ],
    [
      "issue-s3141",
      {
        issue: "ISSUE_S3141",
        ...COMMUN,
        reasonCodes: ["PERMISSION_MINEUR"],
        support: "S3141",
      },
    ],
    [
      "issue-non-eligible",
      {
        issue: "ISSUE_NON_ELIGIBLE",
        ...SANS_SUPPORT,
        reasonCodes: ["AUCUN_MOTIF_TRANSPORT"],
      },
    ],
    [
      "issue-etablissement",
      {
        issue: "ISSUE_ETABLISSEMENT",
        ...SANS_SUPPORT,
        reasonCodes: ["ARTICLE80_ETABLISSEMENT"],
      },
    ],
    [
      "issue-permission-patient",
      {
        issue: "ISSUE_PERMISSION_PATIENT",
        ...SANS_SUPPORT,
        reasonCodes: ["MOTIF_QUALIFIE"],
      },
    ],
    [
      "issue-convocation",
      {
        issue: "ISSUE_CONVOCATION",
        ...QUALIFIE,
        ...SANS_SUPPORT,
      },
    ],
    [
      "issue-dap-etranger-a-examiner",
      {
        issue: "ISSUE_DAP_ETRANGER_A_EXAMINER",
        mode: "TAP",
        transportComposition: "terrestrial_only",
        reasonCodes: ["TRANSPORT_ETRANGER_EXAMEN_CAISSE"],
        support: "S3139h",
      },
    ],
  ])("%s", (seed, attendu) => {
    expect(journalDe(seed)).toEqual(attendu);
  });
});

describe("la composition du transport dans le journal", () => {
  it("garde la catégorie ambulance pour un patient bariatrique, sans le niveau", () => {
    const reponses: Reponses = {
      ...reponsesDe("issue-pmt"),
      "Q1.2": ["8_BRANCARDAGE"],
      "Q1.3": ["1_FORTE_CORPULENCE", "5_DIALYSE"],
      "Q1.3.a": "1_OUI",
      "Q1.3.bariatrique": "1_NIVEAU_1",
    };

    expect(journalDeReponses(reponses)).toEqual({
      issue: "ISSUE_PMT",
      mode: "AMBULANCE",
      transportComposition: "terrestrial_only",
      reasonCodes: ["MOTIF_QUALIFIE"],
      support: "S3138g",
    });
    expect(JSON.stringify(journalDeReponses(reponses))).not.toMatch(
      /bariatrique|niveau/,
    );
  });
  it.each([
    ["un trajet terrestre seul", "issue-pmt", "terrestrial_only", "TAP"],
    [
      "la ligne régulière seule",
      "issue-dap-avion-ou-bateau",
      "regular_line_only",
      null,
    ],
    ["un trajet mixte", "issue-dap-trajet-mixte", "mixed", "TAP"],
    [
      "un résultat sans support",
      "issue-caisse-etranger",
      "not_applicable",
      null,
    ],
  ] as const)("%s part en %s", (_, seed, code, mode) => {
    expect(compositionDe(reponsesDe(seed))).toEqual({
      transportComposition: code,
      mode,
    });
  });

  it("la ligne régulière sans réponse en Q2.3.2.terrestre part inconnue, sans mode", () => {
    const { "Q2.3.2.terrestre": _, ...sansReponse } = reponsesDe(
      "issue-dap-avion-ou-bateau",
    );

    expect(compositionDe(sansReponse)).toEqual({
      transportComposition: "unknown",
      mode: null,
    });
  });
});
