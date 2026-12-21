import { describe, expect, it } from "vitest";
import type { Questions } from "../../../../core/models/eligibilite/questions/reponses.types";
import {
  type Answers,
  Questionnaire,
} from "../../../../core/socle/questionnaire-engine";
import { model } from "../../../../front/models/eligibilite";
import { MATERNITE_ETABLIE } from "./reponses-de-la-branche";

describe("l'urgence à deux places", () => {
  it.todo(
    "Engagement maternité · se pose à la branche pour un trajet court : le trajet ne la demande pas",
  );

  it("se pose au trajet au-delà de 150 km : la branche ne la repose pas", () => {
    expect(urgences({ ...LONGUE, "Q2.3.4": "2_NON" })).toEqual(["P2/trajet"]);
  });

  it.todo(
    "Engagement maternité · répondue à la branche, puis le trajet allongé : posée au trajet, déjà répondue",
  );

  it.todo(
    "Engagement maternité · répondue au trajet, puis le trajet raccourci : la branche la pose, déjà répondue",
  );
});

const LONGUE: Answers<Questions> = {
  ...MATERNITE_ETABLIE,
  "Q2.1": "1_CONSULTATION",
  "Q2.3.1": "3_PLUS_DE_CENT_CINQUANTE_KM",
  "Q2.3.3": "2_NON",
};

const pages = Questionnaire.pagesOf(model.core.questionnaire);

const urgences = (reponses: Answers) => {
  const lue = new Questionnaire(pages, model.core.relevance).readWith(reponses);
  return lue
    .askedPages()
    .filter((page) => lue.questionsOn(page).some(({ id }) => id === "Q2.3.4"))
    .map(({ id }) => id);
};
