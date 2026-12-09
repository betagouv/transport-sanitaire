import { given, question } from "../../question.ts";
import { Q1_1 } from "./q1-1.question.ts";

const sansProfessionnel = given
  .question(Q1_1)
  .answer()
  .isOneOf("1_SEUL", "2_AVEC_UN_PROCHE");

export const Q1_4 = question
  .singleChoice(
    "Q1.4",
    "Le patient pouvant réaliser le trajet sans intervention d’un professionnel, merci de préciser sa préférence en matière de transport.",
  )
  .possibleAnswers({
    "1_VEHICULE_PERSONNEL": "Véhicule personnel",
    "2_TRANSPORTS_EN_COMMUN": "Transports en commun terrestres",
  })
  .labelFrom(({ answers }) =>
    answers.question(Q1_1).is("2_AVEC_UN_PROCHE")
      ? "Le patient pouvant réaliser le trajet avec l’aide d’un proche, sans intervention d’un professionnel, merci de préciser sa préférence en matière de transport."
      : "Le patient pouvant réaliser le trajet en toute autonomie, sans intervention d’un professionnel, merci de préciser sa préférence en matière de transport.",
  )
  .possibleAnswer("1_VEHICULE_PERSONNEL", (possibleAnswer) =>
    possibleAnswer.description(
      [
        "Véhicule du patient ou celui d'un proche",
        "Prise en charge sur la base de 0,30€/km + parking et péage",
        "Remboursement en moins d'une semaine",
      ].join("\n"),
    ),
  )
  .possibleAnswer("2_TRANSPORTS_EN_COMMUN", (possibleAnswer) =>
    possibleAnswer.description(
      [
        "Prise en charge des tickets de transport en commun et du train en 2e classe",
        "Remboursement en moins d'une semaine",
      ].join("\n"),
    ),
  )
  .appliesWhen(sansProfessionnel)
  .dependsOn(Q1_1);
