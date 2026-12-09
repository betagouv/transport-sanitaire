import { describe, expect, it } from "vitest";
import type { ValidatedAnswers } from "../../../core/socle";
import type { SimulationModel } from "../../../core/socle/model.types";
import { EstablishAPreconisation } from "../../../core/socle/simulation";
import { modeleDeTest } from "../modele-de-test";

const lue = (validated: ValidatedAnswers, id: string) => {
  const question = validated.question(id);
  if (!question.isValidated()) return "non validée";
  return { offered: question.offeredPossibleAnswers(), answer: question.value };
};

const model: SimulationModel = {
  ...modeleDeTest.core,
  preconisation: {
    faits: (_, validated) => ({
      boisson: lue(validated, "boisson"),
      accompagnements: lue(validated, "accompagnements"),
      quantite: lue(validated, "quantite"),
    }),
    cibles: () => ({}),
    reads: modeleDeTest.core.preconisation.reads,
  },
};

describe("le calcul des faits", () => {
  it("reçoit les questions validées, avec ce qui s'y proposait", () => {
    const answers = { boisson: "the", accompagnements: ["lait"] };
    expect(new EstablishAPreconisation(model).execute(answers).faits).toEqual({
      boisson: { offered: ["the", "cafe", "rien"], answer: "the" },
      accompagnements: {
        offered: ["lait", "sucre", "aucun"],
        answer: ["lait"],
      },
      quantite: "non validée",
    });
  });

  it("ne reçoit pas une question qui ne s'est pas posée", () => {
    expect(
      new EstablishAPreconisation(model).execute({ boisson: "rien" }).faits,
    ).toEqual({
      boisson: { offered: ["the", "cafe", "rien"], answer: "rien" },
      accompagnements: "non validée",
      quantite: "non validée",
    });
  });

  it("ne reçoit pas les questions d'après le verrou", () => {
    const answers = { boisson: "the", accompagnements: ["aucun"], quantite: 2 };
    expect(
      new EstablishAPreconisation(model).execute(answers).faits,
    ).toMatchObject({
      quantite: "non validée",
    });
  });
});
