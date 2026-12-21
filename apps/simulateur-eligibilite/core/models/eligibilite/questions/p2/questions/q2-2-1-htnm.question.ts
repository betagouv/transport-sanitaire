import { Q1_3 } from "../../p1/questions/q1-3.question.ts";
import { given, question } from "../../question.ts";
import { ConflitDeLieux } from "../lieux/conflit-de-lieux.service.ts";
import { Q2_1_G } from "./q2-1.question.ts";
import { Q2_2_1 } from "./q2-2-1.question.ts";

const couple = question
  .singleChoice("Q2.2.1.htnm", "Entre quels lieux ce transport est-il prévu ?")
  .possibleAnswers({
    "1_DOMICILE_HEBERGEMENT":
      "Entre le domicile du patient et l’Hébergement Temporaire Non Médicalisé (HTNM)",
    "2_HEBERGEMENT_SOINS":
      "Entre l’Hébergement Temporaire Non Médicalisé (HTNM) et l’établissement où le patient reçoit ses soins",
    "3_AUTRE": "Un autre trajet",
  })
  .appliesWhen(given.question(Q2_2_1).answer().checked("5_HTNM"))
  .shownUnder(Q2_2_1, "5_HTNM")
  .mattersWhile(given.cible("cible_htnm_couple_a_preciser").isOui())
  .dependsOn({ question: Q2_2_1, possibleAnswers: ["5_HTNM"] });

export const Q2_2_1_HTNM = couple.inconsistentWhen(
  ...ConflitDeLieux.incoherence("couple", {
    soins: Q1_3,
    sousType: Q2_1_G,
    situations: Q2_2_1,
    couple,
  }),
);
