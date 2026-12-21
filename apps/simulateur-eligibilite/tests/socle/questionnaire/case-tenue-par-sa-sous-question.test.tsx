import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { page, QuestionFactory, ReadingFactory } from "../../../core/socle";
import { afficher } from "./afficher";

type Questions = {
  cas: readonly ("a" | "b")[];
  precision: "a" | "b";
  suite: string;
};

const question = new QuestionFactory<Questions>();
const given = new ReadingFactory<Questions>();

const CAS = question
  .multipleChoice("cas", "Quels cas ?")
  .possibleAnswers({ a: "Un cas", b: "Un autre cas" });
const PRECISION = question
  .singleChoice("precision", "Quelle précision ?")
  .possibleAnswers({ a: "Oui", b: "Non" })
  .optional()
  .appliesWhen(given.question("cas").answer().checked("a"))
  .shownUnder("cas", "a")
  .dropsItsAnchorWhenUnanswered();

const PAGE_DES_CAS = page("cas", CAS, PRECISION);
const SUITE = page("suite", question.text("suite", "Une suite ?"));

const caseUn = () => screen.getByRole("checkbox", { name: "Un cas" });
const caseAutre = () => screen.getByRole("checkbox", { name: "Un autre cas" });
const suite = () => screen.queryByRole("textbox", { name: "Une suite ?" });

describe("une case tenue par sa sous-question, à l'écran", () => {
  it("« Suivant » sans réponse décoche la case et refuse la page", async () => {
    const { user, reponses } = afficher([PAGE_DES_CAS, SUITE]);
    await user.click(caseUn());
    await screen.findByRole("group", { name: /^Quelle précision/ });

    await user.click(screen.getByRole("button", { name: "Suivant" }));

    expect(caseUn()).not.toBeChecked();
    expect(
      screen.getByText("Cochez au moins une réponse."),
    ).toBeInTheDocument();
    expect(suite()).toBeNull();
    expect(reponses()).toBeUndefined();
  });

  it("une autre case cochée reste, et la page avance", async () => {
    const { user } = afficher([PAGE_DES_CAS, SUITE]);
    await user.click(caseUn());
    await user.click(caseAutre());

    await user.click(screen.getByRole("button", { name: "Suivant" }));

    expect(
      await screen.findByRole("textbox", { name: "Une suite ?" }),
    ).toBeInTheDocument();
  });

  it("avec sa réponse, la case reste et la page avance", async () => {
    const { user } = afficher([PAGE_DES_CAS, SUITE]);
    await user.click(caseUn());
    await user.click(screen.getByRole("radio", { name: "Oui" }));

    await user.click(screen.getByRole("button", { name: "Suivant" }));

    expect(
      await screen.findByRole("textbox", { name: "Une suite ?" }),
    ).toBeInTheDocument();
  });
});
