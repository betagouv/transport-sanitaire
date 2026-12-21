import { describe, expect, it } from "vitest";
import { model } from "../../../../core/models/eligibilite";
import type { Faits } from "../../../../core/models/eligibilite/faits/noms.constants";
import type { Questions } from "../../../../core/models/eligibilite/questions/reponses.types";
import {
  type Answers,
  OpenActions,
  Questionnaire,
} from "../../../../core/socle/questionnaire-engine";
import { EstablishAPreconisation } from "../../../../core/socle/simulation";

type Reponses = Answers<Questions>;

const ACTION = "Signaler un autre motif pour ce trajet";
const pages = Questionnaire.pagesOf(model.questionnaire);
const pageDe = (id: string) => pages.find((candidate) => candidate.id === id);
const pagesDe = (id: string) =>
  pages.filter((page) => id.split(",").includes(page.id));
const lue = (reponses: Reponses) => new Questionnaire(pages).readWith(reponses);
const posees = (reponses: Reponses, ...ids: string[]) => {
  const read = lue(reponses);
  return pagesDe(ids.join(",")).flatMap((page) =>
    read.questionsOn(page).map(({ id }) => id),
  );
};
const q221 = (reponses: Reponses) => {
  const read = lue(reponses);
  const page = pageDe("P2/contextes-situations");
  const question = page
    ? read.questionsOn(page).find(({ id }) => id === "Q2.2.1")
    : undefined;
  return question?.kind === "multiple choice" ? question : undefined;
};
const faits = (reponses: Reponses) =>
  new EstablishAPreconisation(model).execute(reponses).faits as Faits;

const SEUL: Reponses = {
  "Q0.1": "1_VERIFIER",
  "Q1.1": "1_SEUL",
  "Q1.3": ["7_AUCUNE"],
  "Q1.4": "1_VEHICULE_PERSONNEL",
  "Q2.2.1.b": ["0_AUCUN"],
  "Q2.3.1": "1_CINQUANTE_KM_OU_MOINS",
  "Q2.3.2": false,
};
const seance = (q13: Questions["Q1.3"], autres: Reponses = {}): Reponses => ({
  ...SEUL,
  "Q1.3": q13,
  ...autres,
});
const ouverte = (question: string, action = ACTION) => ({
  [OpenActions.key(question, action)]: true,
});

describe("Q2.2.1 après une séance établie", () => {
  it.each([
    ["la chimiothérapie", seance(["3_CHIMIOTHERAPIE"])],
    ["la radiothérapie", seance(["4_RADIOTHERAPIE"])],
    ["l'hémodialyse confirmée", seance(["5_DIALYSE"], { "Q1.3.a": "1_OUI" })],
  ] as const)("retire 14 de la liste principale pour %s", (_, reponses) => {
    const question = q221(reponses);

    expect(question?.possibleAnswers.map(({ value }) => value)).not.toContain(
      "14_EXAMEN_MATERNITE",
    );
    expect(question?.revealedPossibleAnswers.map(({ value }) => value)).toEqual(
      ["14_EXAMEN_MATERNITE"],
    );
    expect(question?.revealedPossibleAnswers[0]?.revealedBy).toBe(ACTION);
  });

  it("garde 14 dans la liste principale pour une dialyse au sous-type inconnu", () => {
    const reponses = seance(["5_DIALYSE"]);

    expect(q221(reponses)?.possibleAnswers.map(({ value }) => value)).toContain(
      "14_EXAMEN_MATERNITE",
    );
    expect(q221(reponses)?.revealedPossibleAnswers).toEqual([]);
  });

  it("action ouverte, 14 cochée garde la séance et qualifie la maternité", () => {
    const reponses: Reponses = {
      ...seance(["3_CHIMIOTHERAPIE"]),
      ...ouverte("Q2.2.1"),
      "Q2.2.1": ["14_EXAMEN_MATERNITE"],
      "Q2.14.eloignement": ["1_PLUS_DE_QUARANTE_CINQ_MINUTES"],
    };
    const read = lue(reponses);

    expect(read.validated.toJSON()["Q2.2.1"]?.answer).toEqual([
      "14_EXAMEN_MATERNITE",
    ]);
    expect(posees(reponses, "P2/branche")).toContain("Q2.14.eloignement");
    expect(posees(reponses, "P2/branche")).not.toContain("Q2.14.motif");
    expect(faits(reponses).fait_dap_maternite.value).toBe(true);
    expect(faits(reponses).fait_htnm_hors_maternite.value).toBe(false);
  });

  it("cochée seule, 14 ne déduit ni 15 ni l'accord de la caisse", () => {
    const reponses: Reponses = {
      ...seance(["3_CHIMIOTHERAPIE"]),
      ...ouverte("Q2.2.1"),
      "Q2.2.1": ["14_EXAMEN_MATERNITE"],
    };

    expect(posees(reponses, "P2/branche")).toContain("Q2.14.eloignement");
    expect(posees(reponses, "P2/branche")).not.toContain("Q2.14.motif");
    expect(faits(reponses).fait_dap_maternite.value).toBeUndefined();
  });

  it("action fermée et « Non » laissent 14 non proposée et non cochée", () => {
    const reponses = {
      ...seance(["3_CHIMIOTHERAPIE"]),
      "Q2.2.1": ["0_AUCUNE"],
    } as Reponses;
    const read = lue(reponses);

    expect(read.validated.toJSON()["Q2.2.1"]?.offered).not.toContain(
      "14_EXAMEN_MATERNITE",
    );
    expect(read.validated.toJSON()["Q2.2.1"]?.answer).toEqual(["0_AUCUNE"]);
    expect(faits(reponses).fait_dap_maternite.value).toBe(false);
  });

  it("action ouverte, non cochée et « Non » écartent 14 proposée", () => {
    const reponses = {
      ...seance(["3_CHIMIOTHERAPIE"]),
      ...ouverte("Q2.2.1"),
      "Q2.2.1": ["0_AUCUNE"],
    } as Reponses;
    const read = lue(reponses);

    expect(read.validated.toJSON()["Q2.2.1"]?.offered).toContain(
      "14_EXAMEN_MATERNITE",
    );
    expect(read.validated.toJSON()["Q2.2.1"]?.answer).toEqual(["0_AUCUNE"]);
  });

  it("une ancienne valeur groupée maternité ne vaut ni 14 ni 15", () => {
    const vieille: Reponses = {
      ...seance(["3_CHIMIOTHERAPIE"]),
      "Q2.2.1": ["4_MATERNITE_ELOIGNEE" as never],
    };
    const avecAucune: Reponses = {
      ...vieille,
      "Q2.2.1": ["4_MATERNITE_ELOIGNEE", "0_AUCUNE"] as never,
    };

    expect(lue(vieille).validated.toJSON()["Q2.2.1"]?.answer).toBeUndefined();
    expect(faits(vieille).fait_dap_maternite.value).not.toBe(true);
    expect(faits(avecAucune).fait_dap_maternite.value).not.toBe(true);
    expect(posees(avecAucune, "P2/branche")).not.toContain("Q2.14.eloignement");
  });

  it("action fermée, 14 cochée n'est pas retenue", () => {
    const reponses = {
      ...seance(["3_CHIMIOTHERAPIE"]),
      "Q2.2.1": ["14_EXAMEN_MATERNITE"],
    } as Reponses;
    const read = lue(reponses);

    expect(read.validated.toJSON()["Q2.2.1"]?.answer).toBeUndefined();
  });
});
