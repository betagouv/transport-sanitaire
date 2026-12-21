import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { page, QuestionFactory } from "../../../core/socle";
import { afficher } from "./afficher";

type Questions = {
  note: string;
  tranche: "un" | "deux";
  suite: string;
};

const question = new QuestionFactory<Questions>();

const PAGE = page(
  "tranche",
  question.text("note", "Une note ?"),
  question
    .singleChoice("tranche", "Quelle tranche ?")
    .possibleAnswers({ un: "Tranche 1", deux: "Tranche 2" })
    .clearable(),
);
const SUITE = page("suite", question.text("suite", "Une suite ?"));

const effacer = () =>
  screen.queryByRole("button", { name: "Effacer le choix" });
const groupe = () => screen.getByRole("group", { name: "Quelle tranche ?" });

describe("un choix unique effaçable", () => {
  it("sans choix, n'affiche pas le bouton", () => {
    afficher([PAGE, SUITE]);

    expect(effacer()).toBeNull();
  });

  it("efface la réponse, rend le focus au groupe, sans avancer", async () => {
    const { user } = afficher([PAGE, SUITE]);
    await user.click(screen.getByRole("radio", { name: "Tranche 1" }));

    expect(effacer()).not.toBeNull();
    expect(screen.queryByRole("textbox", { name: "Une suite ?" })).toBeNull();

    await user.click(effacer() as HTMLElement);

    expect(screen.getByRole("radio", { name: "Tranche 1" })).not.toBeChecked();
    expect(effacer()).toBeNull();
    expect(groupe()).toHaveFocus();
    expect(groupe()).toHaveAttribute("tabindex", "-1");
    expect(screen.queryByRole("textbox", { name: "Une suite ?" })).toBeNull();
  });
});
