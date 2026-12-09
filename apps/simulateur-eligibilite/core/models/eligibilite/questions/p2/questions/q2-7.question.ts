import { Q1_3 } from "../../p1/questions/q1-3.question.ts";
import { given, question } from "../../question.ts";

const desAdultesAProposer = given
  .question(Q1_3)
  .answer()
  .checked("8_MINEUR_SOINS_CONTINUS")
  .not();

export const Q2_7 = question
  .singleChoice("Q2.7", "Âge du patient pendant la période prescrite")
  .possibleAnswers({
    "1_MOINS_DE_SEIZE_ANS": "Moins de 16 ans.",
    "2_SEIZE_A_DIX_NEUF_ANS": "De 16 à 19 ans.",
    "3_ADULTE_AUTORISEE":
      "20 ans ou plus : permission autorisée, liée aux soins ou à l’organisation de l’établissement.",
    "4_ADULTE_A_SA_CHARGE":
      "20 ans ou plus : transport exceptionnel demandé par écrit par le patient, sans fondement médical, pouvant lui être facturé.",
  })
  .mattersWhile(given.fait("fait_permission").isOui())
  .possibleAnswer("3_ADULTE_AUTORISEE", (possibleAnswer) =>
    possibleAnswer.offeredWhen(desAdultesAProposer),
  )
  .possibleAnswer("4_ADULTE_A_SA_CHARGE", (possibleAnswer) =>
    possibleAnswer.offeredWhen(desAdultesAProposer),
  );

const aLaChargeDuPatient = given
  .question(Q2_7)
  .answer()
  .is("4_ADULTE_A_SA_CHARGE");

export const Q2_7_A = question
  .singleChoice(
    "Q2.7.a",
    "L’établissement confirme-t-il que ce transport correspond à une prestation exceptionnelle facturable au patient ?",
  )
  .possibleAnswers({
    "1_OUI": "Oui, les conditions de facturation ont été vérifiées.",
    "2_NON": "Non.",
  })
  .appliesWhen(aLaChargeDuPatient)
  .dependsOn(Q2_7)
  .shownUnder(Q2_7, "4_ADULTE_A_SA_CHARGE");
