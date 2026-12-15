import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { page, QuestionFactory } from "../../../core/socle";
import { afficher } from "./afficher";

const question = new QuestionFactory<{ duree: string }>();

const DUREE = page("duree", question.text("duree", "Pour combien de temps ?"));

describe("identifiant de la question dans son libellé", () => {
  it("précède le libellé quand la recette locale le demande", () => {
    afficher([DUREE], undefined, true);

    expect(
      screen.getByRole("textbox", { name: "duree Pour combien de temps ?" }),
    ).toBeInTheDocument();
  });

  it("laisse le libellé habituel sinon", () => {
    afficher([DUREE]);

    expect(
      screen.getByRole("textbox", { name: "Pour combien de temps ?" }),
    ).toBeInTheDocument();
  });
});
