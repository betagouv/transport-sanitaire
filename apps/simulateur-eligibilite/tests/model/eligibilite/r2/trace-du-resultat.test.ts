import { describe, expect, it } from "vitest";
import { CIBLES_ENUMEREES } from "../../../../core/models/eligibilite/cibles/noms.constants";
import { R2 } from "../../../../core/models/eligibilite/r2/r2.service";
import { SEEDS } from "../../../../core/models/eligibilite/seeds-catalogue";
import {
  BRANCARD_20_KM,
  faits,
  type Reponses,
} from "../p2/reponses-de-la-branche";
import {
  lectureDe,
  PATIENT_SEUL,
  SANS_SITUATION,
} from "../p2/reponses-de-la-permission";
import { HAD_A_DOMICILE, SEJOUR } from "../p2/reponses-du-transfert";

const traceDe = (reponses: Reponses) => R2.of(lectureDe(reponses)).trace;

const seed = (id: string): Reponses => {
  const trouvee = SEEDS.find((candidate) => candidate.id === id);
  if (!trouvee) throw new Error(`Seed inconnue : ${id}`);
  return trouvee.answers;
};

const SEJOUR_SANS_SOIN = { careFamily: 14, hospitalisation: "H-SEJOUR" };

const CAS: readonly [
  rang: number,
  seed: string,
  criteres: number[],
  permissionRepeated: boolean | undefined,
  precisions: object,
][] = [
  [0, "issue-pmt", [1, 5], undefined, { hospitalisation: "H-SEANCE-HE" }],
  [
    1,
    "issue-dap-sans-urgence",
    [1, 5],
    undefined,
    { hospitalisation: "H-SEANCE-HE" },
  ],
  [
    2,
    "issue-dap-urgence-attestee",
    [1, 5],
    undefined,
    { hospitalisation: "H-SEANCE-HE" },
  ],
  [3, "issue-s3141", [1, 5], false, SEJOUR_SANS_SOIN],
  [4, "issue-non-eligible", [1], undefined, { careFamily: 1 }],
  [
    5,
    "issue-caisse",
    [1],
    undefined,
    { article80Context: { kind: "transfer", duration: "permanent" } },
  ],
  [
    6,
    "issue-etablissement",
    [1],
    undefined,
    { article80Context: { kind: "transfer", duration: "temporary" } },
  ],
  [
    7,
    "issue-permission-patient",
    [1],
    undefined,
    {
      ...SEJOUR_SANS_SOIN,
      permissionContext: { kind: "adult-explicit" },
    },
  ],
  [
    8,
    "issue-convocation",
    [1],
    undefined,
    { careFamily: 14, convocationContext: { kind: "control" } },
  ],
  [
    9,
    "issue-dap-etranger-a-examiner",
    [1, 5],
    undefined,
    { hospitalisation: "H-SEANCE-HE", repeatedTripsPlanned: true },
  ],
];

describe("la trace des dix seeds", () => {
  it("couvre les dix issues, au moins une seed chacune", () => {
    const issues = new Set(
      SEEDS.flatMap(({ expected }) => expected.cible_issue_id ?? []),
    );
    expect([...issues].sort()).toEqual(
      [...CIBLES_ENUMEREES.cible_issue_id].sort(),
    );
  });

  describe.each(CAS)(
    "oracle n° %i : %s",
    (_rang, id, criteres, repetee, precisions) => {
      const trace = traceDe(seed(id));

      if (id === "issue-caisse")
        it.todo(
          "Article 80 · oracle n° 5 : issue-caisse, garde les cibles des règles",
        );
      else
        it("garde les cibles des règles", () => {
          expect(trace.cibles.cible_issue_id.value).toBe(
            SEEDS.find((candidate) => candidate.id === id)?.expected
              .cible_issue_id,
          );
        });

      it("liste les critères de Q1.2 réellement choisis", () => {
        expect(trace.criteres).toEqual(criteres);
      });

      it("ne dit Q2.8.5 que si elle s'est posée", () => {
        expect(trace.permissionRepeated).toBe(repetee);
        expect("permissionRepeated" in trace).toBe(repetee !== undefined);
      });

      it("ne donne que les précisions que les réponses prouvent", () => {
        expect(trace.precisions).toEqual(precisions);
      });

      it("n'invente pas de partie terrestre", () => {
        expect("partieTerrestre" in trace).toBe(false);
      });
    },
  );
});

describe("la trace, quand les réponses manquent ou ne comptent plus", () => {
  it("donne les faits qu'elle lit tels que la préconisation les établit", () => {
    const trace = traceDe(BRANCARD_20_KM);
    const etablis: Readonly<Record<string, unknown>> = faits(BRANCARD_20_KM);
    expect(trace.faits).toEqual(
      Object.fromEntries(
        Object.keys(trace.faits).map((nom) => [nom, etablis[nom]]),
      ),
    );
  });

  it("donne des critères vides quand Q1.2 ne se pose pas", () => {
    expect(traceDe(PATIENT_SEUL).criteres).toEqual([]);
  });

  it("ne reprend pas une réponse à une question qui ne se pose plus", () => {
    const restes = {
      ...SANS_SITUATION,
      "Q2.1": "1_CONSULTATION",
      "Q1.2": ["8_BRANCARDAGE"],
      "Q2.7": "4_ADULTE_A_SA_CHARGE",
      "Q2.8.5": "1_OUI",
    } as Reponses;
    const trace = traceDe(restes);
    expect(trace.criteres).toEqual([]);
    expect("permissionRepeated" in trace).toBe(false);
    expect(trace.precisions.permissionContext).toBeUndefined();
  });

  it("garde une clé absente, et non une valeur vide, pour une précision inconnue", () => {
    const { precisions } = traceDe(seed("issue-pmt"));
    expect(Object.keys(precisions)).toEqual(["hospitalisation"]);
  });
});

describe("le séjour réel", () => {
  it("se dit quand une réponse le prouve, sans redécouper le lexique", () => {
    expect(traceDe(SEJOUR).sejourReel).toBe(true);
  });

  it("reste absent pour l'admission en HAD à domicile", () => {
    expect("sejourReel" in traceDe(HAD_A_DOMICILE)).toBe(false);
  });
});
