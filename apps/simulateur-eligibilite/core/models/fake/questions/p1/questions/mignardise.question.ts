import { given, question } from "../../question.ts";
import { ACCOMPAGNEMENTS } from "./accompagnements.question.ts";
import { BOISSON } from "./boisson.question.ts";

export const MIGNARDISE = mignardise().appliesWhen(
  given.question(BOISSON).answer().is("cafe"),
);

export const MIGNARDISE_AU_SERVICE = mignardise()
  .unlessAskedBefore()
  .appliesWhen(given.question(ACCOMPAGNEMENTS).answer().checked("lait"));

function mignardise() {
  return question
    .singleChoice("mignardise", "Une mignardise avec ?")
    .possibleAnswers({
      speculoos: "Un spéculoos",
      chocolat: "Un carré de chocolat",
    })
    .hint(
      "Démontre : une question déclarée sur deux pages, sous une seule réponse. Avec un café, elle se pose ici ; avec un thé au lait, au service. Choisie au service, puis la boisson changée pour un café : elle revient sur cette page, déjà répondue, et le service ne la repose pas.",
    )
    .optional();
}
