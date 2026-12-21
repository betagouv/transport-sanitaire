import { describe, expect, it } from "vitest";
import { page, QuestionFactory, ReadingFactory } from "../../../core/socle";
import { Questionnaire } from "../../../core/socle/questionnaire-engine/questionnaire.vo";

type Questions = {
  source: string;
  cases: readonly ("a" | "b" | "c")[];
  "selon-a-et-b": string;
  dependante: string;
  "dependante-de-dependante": string;
  independante: string;
};

type Id = keyof Questions;

const question = new QuestionFactory<Questions>();

const texte = (id: Id, ...dependsOn: Id[]) =>
  question.text(id, id).dependsOn(...dependsOn);

const SOURCE = page("source", texte("source"));
const PAGES = [
  SOURCE,
  page("dependante", texte("dependante", "source")),
  page(
    "dependante-de-dependante",
    texte("dependante-de-dependante", "dependante"),
  ),
  page("independante", texte("independante")),
];
const QUESTIONNAIRE = new Questionnaire(PAGES);

const CASES = page(
  "cases",
  question
    .multipleChoice("cases", "cases")
    .possibleAnswers({ a: "a", b: "b", c: "c" }),
);
const SELON_A_ET_B = question
  .text("selon-a-et-b", "selon-a-et-b")
  .dependsOn({ question: "cases", possibleAnswers: ["a", "b"] });
const AVEC_CASES = new Questionnaire([CASES, page("selon", SELON_A_ET_B)]);
const cochees = (avant: Questions["cases"], apres: Questions["cases"]) =>
  AVEC_CASES.readWith({ cases: avant, "selon-a-et-b": "x" }).commit(CASES, {
    cases: apres,
  });

const REPONSES = {
  source: "a",
  dependante: "b",
  "dependante-de-dependante": "c",
  independante: "d",
};

describe("validation d'une page", () => {
  it("efface les réponses dépendantes, de proche en proche", () => {
    expect(
      QUESTIONNAIRE.readWith(REPONSES).commit(SOURCE, { source: "z" }),
    ).toEqual({
      source: "z",
      independante: "d",
    });
  });

  it("ne touche à rien quand la réponse est la même", () => {
    expect(
      QUESTIONNAIRE.readWith(REPONSES).commit(SOURCE, { source: "a" }),
    ).toEqual(REPONSES);
  });

  it("tient une adresse pour la même, quel que soit l'ordre de ses champs", () => {
    const saisie = {
      street: "3 rue des Lilas",
      postalCode: "75012",
      city: "Paris",
    };
    const reprise = {
      city: "Paris",
      postalCode: "75012",
      street: "3 rue des Lilas",
    };

    expect(
      QUESTIONNAIRE.readWith({ ...REPONSES, source: reprise }).commit(SOURCE, {
        source: saisie,
      }),
    ).toEqual({ ...REPONSES, source: saisie });
  });

  it("efface les réponses dépendantes d'une adresse dont un champ change", () => {
    const adresse = {
      street: "3 rue des Lilas",
      postalCode: "75012",
      city: "Paris",
    };

    expect(
      QUESTIONNAIRE.readWith({ ...REPONSES, source: adresse }).commit(SOURCE, {
        source: { ...adresse, city: "Lyon" },
      }),
    ).toEqual({ source: { ...adresse, city: "Lyon" }, independante: "d" });
  });

  it("garde une réponse quand seules d'autres réponses possibles changent", () => {
    expect(cochees(["a"], ["a", "c"])).toEqual({
      cases: ["a", "c"],
      "selon-a-et-b": "x",
    });
  });

  it("efface une réponse quand l'une de ses réponses possibles change", () => {
    expect(cochees(["a", "c"], ["b", "c"])).toEqual({ cases: ["b", "c"] });
  });

  it("retire la réponse d'une question que la page ne pose plus", () => {
    const { source: _retiree, ...sansSource } = REPONSES;
    expect(QUESTIONNAIRE.readWith(REPONSES).commit(SOURCE, {})).toEqual({
      independante: sansSource.independante,
    });
  });
});

type QuestionsDeCase = {
  cas: readonly ("a" | "b" | "c")[];
  precision: "a" | "b";
  note: string;
  accord: boolean;
  motif: string;
};

const q = new QuestionFactory<QuestionsDeCase>();
const g = new ReadingFactory<QuestionsDeCase>();

const CAS = q
  .multipleChoice("cas", "Quels cas ?")
  .possibleAnswers({ a: "A", b: "B", c: "C" });
const PRECISION = q
  .singleChoice("precision", "Quelle précision ?")
  .possibleAnswers({ a: "A", b: "B" })
  .optional()
  .appliesWhen(g.question("cas").answer().checked("a"))
  .shownUnder("cas", "a")
  .dropsItsAnchorWhenUnanswered();
const ACCORD = q.checkbox("accord", "Accord.");
const MOTIF = q
  .text("motif", "Quel motif ?")
  .optional()
  .appliesWhen(g.question("accord").answer().is(true))
  .shownUnder("accord")
  .dropsItsAnchorWhenUnanswered();
const PAGE_DE_CASES = page(
  "cas",
  CAS,
  PRECISION,
  q.text("note", "Une note ?"),
  ACCORD,
  MOTIF,
);
const QUESTIONNAIRE_DES_CASES = new Questionnaire([PAGE_DE_CASES]);

describe("une case tenue par sa sous-question", () => {
  it("sans réponse, retire la case et garde les autres réponses", () => {
    expect(
      QUESTIONNAIRE_DES_CASES.readWith({}).commit(PAGE_DE_CASES, {
        cas: ["a", "c"],
        note: "gardée",
      }),
    ).toEqual({ cas: ["c"], note: "gardée" });
  });

  it("seule case cochée, la parente reste sans réponse", () => {
    expect(
      QUESTIONNAIRE_DES_CASES.readWith({}).commit(PAGE_DE_CASES, {
        cas: ["a"],
        note: "gardée",
      }),
    ).toEqual({ note: "gardée" });
    expect(
      QUESTIONNAIRE_DES_CASES.readWith({}).commit(PAGE_DE_CASES, {
        accord: true,
        note: "gardée",
      }),
    ).toEqual({ accord: false, note: "gardée" });
  });

  it("avec sa réponse, ne change rien", () => {
    expect(
      QUESTIONNAIRE_DES_CASES.readWith({}).commit(PAGE_DE_CASES, {
        cas: ["a", "c"],
        precision: "b",
        note: "gardée",
      }),
    ).toEqual({ cas: ["a", "c"], precision: "b", note: "gardée" });
    expect(
      QUESTIONNAIRE_DES_CASES.readWith({}).commit(PAGE_DE_CASES, {
        accord: true,
        motif: "justifié",
        note: "gardée",
      }),
    ).toEqual({ accord: true, motif: "justifié", note: "gardée" });
  });

  it("d'anciennes réponses sans sous-réponse se restaurent décochées", () => {
    expect(
      QUESTIONNAIRE_DES_CASES.readWith({}).restore(PAGE_DE_CASES, {
        cas: ["a"],
        note: "gardée",
      }),
    ).toEqual({ note: "gardée" });
    expect(
      QUESTIONNAIRE_DES_CASES.readWith({}).restore(PAGE_DE_CASES, {
        accord: true,
        note: "gardée",
      }),
    ).toEqual({ accord: false, note: "gardée" });
  });
});
