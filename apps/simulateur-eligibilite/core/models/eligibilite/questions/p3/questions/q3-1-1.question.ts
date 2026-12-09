import { Q2_13_SENS } from "../../p2/questions/q2-13.question.ts";
import { question } from "../../question.ts";
import type { Context } from "../../question.types.ts";
import { pmtOuDap } from "../conditions/supports-du-complement.condition.ts";
import { SensDuTrajet } from "../lieux/sens-du-trajet.service.ts";
import { Q3_1_2 } from "./q3-1-2.question.ts";

const QUANTITES = {
  "1_ALLER": {
    question: "Combien d’allers simples cette prescription doit-elle couvrir ?",
    aide: "Un aller simple correspond à un seul trajet vers le lieu de soins.",
  },
  "2_RETOUR": {
    question:
      "Combien de retours simples cette prescription doit-elle couvrir ?",
    aide: "Un retour simple correspond à un seul trajet depuis le lieu de soins.",
  },
  "3_ALLER_RETOUR_EQUIVALENT": {
    question: "Combien d’allers-retours cette prescription doit-elle couvrir ?",
    aide: "Un aller-retour comprend deux trajets : un aller et un retour. Exemple : 3 allers-retours = 3 allers et 3 retours.",
  },
} as const;

const uneQuantiteAPoser = pmtOuDap.and(
  SensDuTrajet.CHOISI.compute(
    (sens) => sens !== undefined && sens in QUANTITES,
  ),
);

function sensAvecUnite(answers: Context["answers"]): keyof typeof QUANTITES {
  const sens = SensDuTrajet.choisi({
    trajetEvalue: answers.question(Q2_13_SENS),
    sens: answers.question(Q3_1_2),
  });
  return sens !== undefined && sens in QUANTITES
    ? (sens as keyof typeof QUANTITES)
    : "1_ALLER";
}

function quantiteDuSens({ answers }: Context): string {
  return QUANTITES[sensAvecUnite(answers)].question;
}

function aideDuSens({ answers }: Context): string {
  return QUANTITES[sensAvecUnite(answers)].aide;
}

export const Q3_1_1 = question
  .number("Q3.1.1", "Combien de trajets cette prescription doit-elle couvrir ?")
  .labelFrom(quantiteDuSens)
  .hintFrom(aideDuSens)
  .integer()
  .min(1)
  .mattersWhile(uneQuantiteAPoser)
  .dependsOn(Q3_1_2)
  .shownUnder(Q3_1_2, "1_ALLER")
  .shownUnder(Q3_1_2, "2_RETOUR")
  .shownUnder(Q3_1_2, "3_ALLER_RETOUR_EQUIVALENT");
