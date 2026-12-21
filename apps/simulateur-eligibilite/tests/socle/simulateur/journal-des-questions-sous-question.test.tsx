import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { page, QuestionFactory, ReadingFactory } from "../../../core/socle";
import type { Model } from "../../../front/socle/model.types";
import { journalDeTest } from "../analytics/envoi/journal-de-test";
import { modeleDeTest } from "../modele-de-test";
import {
  bouton,
  caseACocher,
  ouvrirLeSimulateur,
  question,
  radio,
} from "./questionnaire";

type Questions = {
  cas: readonly ("a" | "b")[];
  precision: "un" | "deux";
  suite: string;
};

const q = new QuestionFactory<Questions>();
const given = new ReadingFactory<Questions>();

const CAS = q
  .multipleChoice("cas", "Quels cas ?")
  .possibleAnswers({ a: "Un cas", b: "Un autre cas" });
const PRECISION = q
  .singleChoice("precision", "Quelle précision ?")
  .possibleAnswers({ un: "Un", deux: "Deux" })
  .optional()
  .clearable()
  .appliesWhen(given.question("cas").answer().checked("a"))
  .shownUnder("cas", "a")
  .dropsItsAnchorWhenUnanswered()
  .trackedAsItsAnchor();
const PAGE_DES_CAS = page("cas", CAS, PRECISION);
const SUITE = page("suite", q.text("suite", "Une suite ?"));

const MODELE = {
  ...modeleDeTest,
  core: {
    ...modeleDeTest.core,
    questionnaire: [
      {
        id: "P1",
        title: "Questionnaire factice",
        pages: [PAGE_DES_CAS, SUITE],
      },
    ],
    complement: { id: "P3", title: "Complément", pages: [] },
  },
} as unknown as Model;

const CAS_QUESTION = { name: /^Quels cas \?$/ };
const PRECISION_QUESTION = { name: /^Quelle précision/ };
const SUITE_FIELD = { name: /^Une suite \?$/ };

describe("une sous-question suivie par sa parente, au journal", () => {
  it("son choix et sa validation comptent pour la parente, jamais sous son id", async () => {
    const { analytics, envoyes } = journalDeTest();
    const user = await ouvrirLeSimulateur({ modele: MODELE, analytics });
    await question(CAS_QUESTION);
    await user.click(caseACocher("Un cas"));
    await screen.findByRole("group", PRECISION_QUESTION);
    await user.click(radio("Un"));

    await user.click(bouton("Suivant"));
    await screen.findByRole("textbox", SUITE_FIELD);

    expect(
      envoyes
        .filter(({ type }) => type === "question_exposed")
        .map(({ question_id }) => question_id),
    ).toEqual(["cas", "suite"]);
    expect(
      envoyes
        .filter(({ type }) => type === "question_interacted")
        .map(({ question_id }) => question_id),
    ).toEqual(["cas"]);
    expect(
      envoyes
        .filter(({ type }) => type === "question_validated")
        .map(({ question_id }) => question_id),
    ).toEqual(["cas"]);
    expect(JSON.stringify(envoyes)).not.toContain("precision");
  });

  it("sans réponse, la case part et la page reste sans validation", async () => {
    const { analytics, envoyes } = journalDeTest();
    const user = await ouvrirLeSimulateur({ modele: MODELE, analytics });
    await question(CAS_QUESTION);
    await user.click(caseACocher("Un cas"));
    await screen.findByRole("group", PRECISION_QUESTION);

    await user.click(bouton("Suivant"));

    expect(screen.getByRole("checkbox", { name: "Un cas" })).not.toBeChecked();
    expect(screen.queryByRole("textbox", SUITE_FIELD)).toBeNull();
    expect(envoyes.some(({ type }) => type === "page_validated")).toBe(false);
    expect(JSON.stringify(envoyes)).not.toContain("precision");
  });

  it("refuse de suivre ou de retirer une case sans place sous une case", () => {
    const libre = new QuestionFactory<{ libre: "un" }>()
      .singleChoice("libre", "Libre")
      .possibleAnswers({ un: "Un" });

    expect(() => libre.trackedAsItsAnchor()).toThrow(
      "libre ne s'affiche sous aucune case",
    );
    expect(() => libre.dropsItsAnchorWhenUnanswered()).toThrow(
      "libre ne s'affiche sous aucune case",
    );
  });
});
