import { describe, expect, it } from "vitest";
import { model } from "../../../../core/models/eligibilite";
import type { Questions } from "../../../../core/models/eligibilite/questions/reponses.types";
import {
  type Answers,
  PageCommitService,
  Questionnaire,
} from "../../../../core/socle/questionnaire-engine";

import { lienAld } from "../p1/lien-ald";

type Reponses = Answers<Questions>;

const pages = Questionnaire.pagesOf(model.questionnaire);
const pageDe = (id: string) => {
  const found = pages.find((candidate) => candidate.id === id);
  if (found === undefined) throw new Error(`Page inconnue : ${id}`);
  return found;
};
const page = pageDe("P2/prestation");
const posees = (reponses: Reponses) =>
  new Questionnaire(pages).readWith(reponses).questionsOn(page);
const ids = (reponses: Reponses) => posees(reponses).map(({ id }) => id);
const reponsesPossiblesDeQ21 = (reponses: Reponses) => {
  const q21 = posees(reponses).find(({ id }) => id === "Q2.1");
  return q21 && "possibleAnswers" in q21
    ? q21.possibleAnswers.map(({ value }) => value)
    : [];
};

const SEUL: Reponses = {
  "Q0.1": "1_VERIFIER",
  "Q1.1": "1_SEUL",
  "Q1.3": ["7_AUCUNE"],
  "Q1.4": "1_VEHICULE_PERSONNEL",
};
const assis = (cas: Questions["Q1.3"], autres: Reponses = {}): Reponses => ({
  "Q0.1": "1_VERIFIER",
  "Q1.1": "3_AVEC_UN_PROFESSIONNEL",
  "Q1.2": ["1_PAS_AUTONOME"],
  "Q1.3": cas,
  ...lienAld(cas),
  ...autres,
});

describe("Q2.1, le motif du déplacement", () => {
  it.each([
    ["un patient seul", SEUL],
    ["un transport assis", assis(["7_AUCUNE"])],
    [
      "une dialyse qui n'est pas une hémodialyse",
      assis(["5_DIALYSE"], { "Q1.3.a": "2_AUTRE_DIALYSE" }),
    ],
    [
      "une ALD sans déficience, chez un patient seul",
      {
        ...SEUL,
        "Q1.3": ["2_ALD", "8_MINEUR_SOINS_CONTINUS"],
        "Q1.3.b": "1_LIEN_DIRECT",
      },
    ],
  ] as const)("se pose pour %s", (_, reponses) => {
    expect(ids(reponses)).toContain("Q2.1");
  });

  it.each([
    [
      "un brancard",
      {
        ...assis(["7_AUCUNE"]),
        "Q1.2": ["8_BRANCARDAGE"],
      } satisfies Reponses,
    ],
    ["une chimiothérapie", assis(["3_CHIMIOTHERAPIE"])],
    ["une hémodialyse", assis(["5_DIALYSE"], { "Q1.3.a": "1_OUI" })],
    ["une ALD à 100 %", assis(["2_ALD"])],
    [
      "une ALD à 100 %, avec un proche",
      {
        ...SEUL,
        "Q1.1": "2_AVEC_UN_PROCHE",
        "Q1.3": ["2_ALD"],
        "Q1.3.b": "1_LIEN_DIRECT",
      },
    ],
    ["un mineur en soins continus", assis(["8_MINEUR_SOINS_CONTINUS"])],
  ] as const)("ne se pose pas quand P1 prouve un motif : %s", (_, reponses) => {
    expect(ids(reponses)).not.toContain("Q2.1");
  });

  it.each([
    ["sans séance en Q1.3", SEUL],
    [
      "avec une séance en Q1.3",
      assis(["5_DIALYSE"], { "Q1.3.a": "2_AUTRE_DIALYSE" }),
    ],
  ] as const)("propose les neuf motifs généraux, %s", (_, reponses) => {
    expect(reponsesPossiblesDeQ21(reponses)).toEqual([
      "1_CONSULTATION",
      "2_DENTISTE_OU_SAGE_FEMME",
      "3_IMAGERIE",
      "4_BIOLOGIE",
      "5_PARAMEDICAL",
      "7_PSYCHOLOGUE",
      "8_HOSPITALISATION",
      "9_TRANSFERT",
      "14_AUTRE",
    ]);
  });

  it("ne pose ni a à e, ni i à l, ni le régime", () => {
    expect(ids({ ...SEUL, "Q2.1": "3_IMAGERIE" })).toEqual(["Q2.1"]);
  });
});

describe("les sous-questions de Q2.1", () => {
  it("pose g pour une hospitalisation", () => {
    expect(ids({ ...SEUL, "Q2.1": "8_HOSPITALISATION" })).toEqual([
      "Q2.1",
      "Q2.1.g",
    ]);
  });

  it("ne précise pas l'autre motif", () => {
    expect(ids({ ...SEUL, "Q2.1": "14_AUTRE" })).toEqual(["Q2.1"]);
  });

  it("pose f une seule fois pour les trois séances, même quand Q2.1 se saute", () => {
    const trois = assis(["3_CHIMIOTHERAPIE", "4_RADIOTHERAPIE", "5_DIALYSE"]);

    expect(ids(trois)).toEqual(["Q2.1.f"]);
  });

  it("ne pose pas f pour une seule séance : la page ne s'affiche pas", () => {
    expect(ids(assis(["3_CHIMIOTHERAPIE"]))).toEqual([]);
  });

  it.each([["1_OUI"], ["2_AUTRE_DIALYSE"]] as const)(
    "pose f avec une dialyse, Q1.3.a valant %s",
    (dialyse) => {
      const seances = assis(["3_CHIMIOTHERAPIE", "5_DIALYSE"], {
        "Q1.3.a": dialyse,
      });
      expect(ids(seances)).toEqual(["Q2.1.f"]);
    },
  );

  it("une dialyse au sous-type inconnu n'est pas une hémodialyse établie", () => {
    expect(ids(assis(["5_DIALYSE"]))).toContain("Q2.1");
    expect(ids(assis(["5_DIALYSE"], { "Q1.3.a": "1_OUI" }))).toEqual([]);
  });

  it("une réponse valide pour les mêmes séances dispense de la question", () => {
    const reponses = assis(
      ["3_CHIMIOTHERAPIE", "4_RADIOTHERAPIE", "5_DIALYSE"],
      { "Q1.3.a": "1_OUI", "Q2.1.f": "1_OUI" },
    );
    const lue = new Questionnaire(pages).readWith(reponses);
    const f = lue.questionsOn(page).find(({ id }) => id === "Q2.1.f");

    expect(lue.validated.toJSON()["Q2.1.f"]?.answer).toBe("1_OUI");
    expect(f?.isFilledBy("1_OUI")).toBe(true);
  });

  it("une nouvelle sélection de séances réexamine Q2.1.f", () => {
    const avant = assis(["3_CHIMIOTHERAPIE", "4_RADIOTHERAPIE", "5_DIALYSE"], {
      "Q2.1.f": "1_OUI",
    });
    const apres = new PageCommitService(pages).commit(avant, pageDe("P1/3"), {
      "Q1.3": ["3_CHIMIOTHERAPIE", "5_DIALYSE"],
    });
    const relue = new Questionnaire(pages).readWith(apres);

    expect(apres).not.toHaveProperty("Q2.1.f");
    expect(relue.questionsOn(page).map(({ id }) => id)).toEqual(["Q2.1.f"]);
  });

  it("bloque f quand les séances ne sont pas le même déplacement", () => {
    const f = posees(assis(["3_CHIMIOTHERAPIE", "4_RADIOTHERAPIE"])).find(
      ({ id }) => id === "Q2.1.f",
    );
    const non =
      f && "possibleAnswers" in f
        ? f.possibleAnswers.find(({ value }) => value === "2_NON")
        : undefined;
    expect(non?.blocks).toContain("une simulation par déplacement");
  });
});
