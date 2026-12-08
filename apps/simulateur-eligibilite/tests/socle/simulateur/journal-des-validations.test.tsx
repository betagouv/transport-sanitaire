// Ce que le questionnaire envoie au journal des parcours pour une page
// validée : une fois par validation, après ses questions. Une validation
// refusée n'en envoie pas. Le parcours est rejoué dans la vraie application.
//
// Le modèle de test pose la boisson puis les accompagnements. Le modèle de
// l'incohérence ajoute une seconde page qui contredit la première.

import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { page, QuestionFactory, ReadingFactory } from "../../../core/socle";
import type { Model } from "../../../front/socle/model.types";
import type { AnalyticsEvent } from "../../../shared/analytics/analytics-event.types";
import { journalDeTest } from "../analytics/envoi/journal-de-test";
import { modeleDeTest } from "../modele-de-test";
import {
  ACCOMPAGNEMENTS,
  allerAuResultat,
  BOISSON,
  bouton,
  ouvrirLeSimulateur,
  question,
  radio,
} from "./questionnaire";

async function ouvrirAvecUnJournal() {
  const { analytics, envoyes } = journalDeTest();
  const user = await ouvrirLeSimulateur({ analytics });
  await question(BOISSON);
  return { user, envoyes };
}

const duType = (envoyes: AnalyticsEvent[], type: AnalyticsEvent["type"]) =>
  envoyes.filter((envoye) => envoye.type === type);

// Le modèle de test, sur un questionnaire dont la seconde page peut contredire
// la première : « Voir le résultat » refuse alors la validation.
type QuestionsQuiSeContredisent = {
  boisson: "the" | "cafe" | "rien";
  sucre: readonly ("oui" | "non")[];
};

const contradictoire = new QuestionFactory<QuestionsQuiSeContredisent>();
const lu = new ReadingFactory<QuestionsQuiSeContredisent>();

const AVEC_UNE_INCOHERENCE: Model = {
  ...modeleDeTest,
  core: {
    ...modeleDeTest.core,
    questionnaire: [
      {
        id: "P1",
        title: "Questionnaire factice",
        pages: [
          page(
            "boisson",
            contradictoire
              .singleChoice("boisson", "Quelle boisson souhaitez-vous ?")
              .possibleAnswers({
                the: "Un thé",
                cafe: "Un café",
                rien: "Rien",
              }),
          ),
          page(
            "sucre",
            contradictoire
              .multipleChoice("sucre", "Du sucre ?")
              .possibleAnswers({ oui: "Oui", non: "Non" })
              .inconsistentWhen(
                lu
                  .question("boisson")
                  .answer()
                  .is("the")
                  .and(lu.question("sucre").answer().checked("oui")),
                "Le thé se boit sans sucre.",
              ),
          ),
        ],
      },
    ],
  } as Model["core"],
};

describe("le journal des pages validées", () => {
  it("une avance automatique envoie la page validée", async () => {
    const { user, envoyes } = await ouvrirAvecUnJournal();

    await user.click(radio("Un thé"));
    await question(ACCOMPAGNEMENTS);

    expect(duType(envoyes, "page_validated")).toEqual([
      expect.objectContaining({ screen: "P1", page_id: "boisson" }),
    ]);
  });

  it("« Suivant » envoie la page validée, après ses questions", async () => {
    const { user, envoyes } = await ouvrirAvecUnJournal();

    await allerAuResultat(user);

    expect(duType(envoyes, "page_validated")).toContainEqual(
      expect.objectContaining({ screen: "P1", page_id: "accompagnements" }),
    );
  });

  it("« Précédent » puis « Suivant » renvoie la page validée sous un nouvel affichage", async () => {
    const { user, envoyes } = await ouvrirAvecUnJournal();
    await allerAuResultat(user);

    await user.click(bouton("Précédent"));
    await question(ACCOMPAGNEMENTS);
    await user.click(bouton("Voir le résultat"));
    await screen.findByRole("heading", { level: 1, name: "Votre commande" });

    const validees = duType(envoyes, "page_validated").filter(
      ({ page_id }) => page_id === "accompagnements",
    );
    const expositions = duType(envoyes, "question_exposed").filter(
      ({ question_id }) => question_id === "accompagnements",
    );
    expect(validees).toHaveLength(2);
    expect(expositions).toHaveLength(2);
    expect(expositions[1]?.exposure_id).not.toBe(expositions[0]?.exposure_id);
  });

  it("une validation refusée n'envoie rien", async () => {
    const { analytics, envoyes } = journalDeTest();
    const user = await ouvrirLeSimulateur({
      analytics,
      modele: AVEC_UNE_INCOHERENCE,
    });
    await user.click(await screen.findByLabelText("Un thé"));
    await user.click(await screen.findByLabelText("Oui"));
    const avant = envoyes.length;
    await user.click(
      screen.getByRole("button", { name: /^(Suivant|Voir le résultat)$/ }),
    );

    expect(
      await screen.findByText("Le thé se boit sans sucre."),
    ).toBeInTheDocument();
    expect(envoyes).toHaveLength(avant);
  });
});
