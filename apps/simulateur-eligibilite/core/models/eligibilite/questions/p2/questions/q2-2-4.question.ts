import { Q1_1 } from "../../p1/questions/q1-1.question.ts";
import { Q1_2 } from "../../p1/questions/q1-2.question.ts";
import { Q1_3 } from "../../p1/questions/q1-3.question.ts";
import { given, question } from "../../question.ts";
import { unMineurEnSoinsContinus } from "../conditions/mineur-en-soins-continus.condition.ts";

export const Q2_2_4 = question
  .singleChoice(
    "Q2.2.4",
    "Le service médical de l’Assurance Maladie a-t-il reconnu que cet enfant a besoin de soins continus pendant plus de six mois ?",
  )
  .hint(
    "Vous pouvez notamment vérifier la décision sur la notification adressée à la famille par la caisse d’assurance maladie.",
  )
  .possibleAnswers({
    "1_OUI": "Oui, j’ai pu vérifier que l’avis est favorable.",
    "2_NON":
      "Non, aucune demande n’a été faite ou le service médical a rendu un avis défavorable.",
    "3_A_VERIFIER":
      "La demande est en cours ou je ne peux pas vérifier la décision.",
  })
  .appliesWhen(unMineurEnSoinsContinus)
  .mattersWhile(given.cible("cible_autre_motif_hors_mineur").isOui().not())
  .dependsOn(Q1_1, Q1_2, Q1_3);
