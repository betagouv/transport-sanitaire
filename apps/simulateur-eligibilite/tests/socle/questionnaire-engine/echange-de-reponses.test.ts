import { describe, expect, it } from "vitest";
import { page, QuestionFactory, ReadingFactory } from "../../../core/socle";
import { Questionnaire } from "../../../core/socle/questionnaire-engine/questionnaire.vo";

type Questions = {
  mode: "permute" | "fige";
  cote: "gauche" | "droit";
  "depart-nom": string;
  "arrivee-nom": string;
};

type Reponses = {
  readonly [Id in keyof Questions]?: Questions[Id];
};

const question = new QuestionFactory<Questions>();
const given = new ReadingFactory<Questions>();

const MODE = question
  .singleChoice("mode", "Mode")
  .possibleAnswers({ permute: "Permute", fige: "Figé" });
const COTE = question
  .singleChoice("cote", "Côté")
  .possibleAnswers({ gauche: "Gauche", droit: "Droit" });
const DEPART = question.text("depart-nom", "Nom du départ");
const ARRIVEE = question.text("arrivee-nom", "Nom de l'arrivée");

const PAGE_DU_MODE = page("mode", MODE);
const PAGE_COTE = page("cote", COTE, DEPART).swapsAnswers(
  COTE,
  given.question("mode").answer().is("permute"),
  [DEPART, ARRIVEE],
);
const PAGE_ARRIVEE = page("arrivee", ARRIVEE);
const PAGES = [PAGE_DU_MODE, PAGE_COTE, PAGE_ARRIVEE];

const INITIAL: Reponses = {
  mode: "permute",
  cote: "gauche",
  "depart-nom": "domicile",
  "arrivee-nom": "hébergement",
};
const BROUILLON: Reponses = {
  cote: "gauche",
  "depart-nom": "domicile",
};

const lu = (reponses: Reponses = INITIAL) =>
  new Questionnaire(PAGES).readWith(reponses);

describe("un échange de réponses entre deux questions", () => {
  it("déplace les réponses sur la page du déclencheur", () => {
    expect(lu().answerOn(PAGE_COTE, BROUILLON, "cote", "droit")).toEqual({
      cote: "droit",
      "depart-nom": "hébergement",
    });
  });

  it("déplace aussi les réponses hors de la page au moment de valider", () => {
    const brouillon = lu().answerOn(PAGE_COTE, BROUILLON, "cote", "droit");

    expect(lu().commit(PAGE_COTE, brouillon)).toEqual({
      mode: "permute",
      cote: "droit",
      "depart-nom": "hébergement",
      "arrivee-nom": "domicile",
    });
  });

  it("ne déplace rien quand la condition est fausse", () => {
    const reponses = { ...INITIAL, mode: "fige" } as Reponses;
    const brouillon = lu(reponses).answerOn(
      PAGE_COTE,
      BROUILLON,
      "cote",
      "droit",
    );

    expect(lu(reponses).commit(PAGE_COTE, brouillon)).toEqual({
      mode: "fige",
      cote: "droit",
      "depart-nom": "domicile",
      "arrivee-nom": "hébergement",
    });
  });

  it("ne déplace rien quand la réponse est effacée", () => {
    expect(lu().answerOn(PAGE_COTE, BROUILLON, "cote", undefined)).toEqual({
      "depart-nom": "domicile",
    });
  });
});
