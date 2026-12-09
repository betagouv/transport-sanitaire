import { Q1_3 } from "../../p1/questions/q1-3.question.ts";
import { given, question } from "../../question.ts";
import { ConflitDeLieux } from "../lieux/conflit-de-lieux.service.ts";
import { Q2_1_G } from "./q2-1.question.ts";
import { Q2_2_1 } from "./q2-2-1.question.ts";

const unCadreAPoser = given
  .question(Q2_2_1)
  .answer()
  .checked("1_HOSPITALISATION")
  .and(given.question(Q2_1_G).answer().is("2_SORTIE").not());

const sejour = question
  .singleChoice(
    "Q2.2.1.cadre",
    "Dans quel cadre le patient est-il actuellement hospitalisé ?",
  )
  .possibleAnswers({
    "1_ETABLISSEMENT": "En séjour dans un établissement de santé.",
    "2_HAD": "En Hospitalisation à Domicile (HAD).",
  })
  .appliesWhen(unCadreAPoser)
  .shownUnder(Q2_2_1, "1_HOSPITALISATION");

export const Q2_2_1_CADRE = sejour.inconsistentWhen(
  ...ConflitDeLieux.incoherence("sejour", {
    soins: Q1_3,
    sousType: Q2_1_G,
    situations: Q2_2_1,
    sejour,
  }),
);
