import { given, question } from "../../question.ts";
import { Q2_2_1_B } from "./q2-2-1.question.ts";

const uneConvocationAnnoncee = given
  .question(Q2_2_1_B)
  .answer()
  .checked("13_CONVOCATION");

export const Q2_10 = question
  .singleChoice(
    "Q2.10",
    "Quelle convocation, quel avis d’audience ou quel appareillage motive ce trajet ?",
  )
  .possibleAnswers({
    "1_CONTROLE_MEDICAL":
      "Convocation au contrôle médical de l’Assurance Maladie.",
    "2_EXPERT_JURIDICTION":
      "Convocation par un médecin-expert ou consultant désigné par une juridiction compétente.",
    "3_AUDIENCE_CONSULTATION":
      "Audience de cette juridiction comportant une consultation clinique.",
    "4_EXPERT_CONTESTATION":
      "Consultation d’un expert désigné pour une contestation médicale.",
    "5_COMMISSION_RECOURS":
      "Convocation d’une commission médicale de recours amiable ou du médecin désigné par elle.",
    "6_APPAREILLAGE": "Déplacement chez un fournisseur d’appareillage.",
    "7_AUCUNE": "Aucune de ces situations.",
  })
  .appliesWhen(uneConvocationAnnoncee);

const unAppareillage = given.question(Q2_10).answer().is("6_APPAREILLAGE");

export const Q2_10_A = question
  .singleChoice(
    "Q2.10.a",
    "Le fournisseur est-il agréé pour cet appareillage ?",
  )
  .possibleAnswers({
    "1_OUI": "Oui.",
    "2_NON": "Non.",
    "3_NE_PEUX_PAS_VERIFIER": "Je ne peux pas le vérifier.",
  })
  .appliesWhen(unAppareillage)
  .dependsOn(Q2_10)
  .shownUnder(Q2_10, "6_APPAREILLAGE");

export const Q2_10_B = question
  .singleChoice("Q2.10.b", "Sélectionnez l’appareillage concerné")
  .possibleAnswers({
    "1_PROTHESE_OCULAIRE_FACIALE": "Prothèse oculaire ou faciale.",
    "2_PODO_ORTHESE": "Podo-orthèse.",
    "3_ORTHOPROTHESE": "Orthoprothèse.",
    "4_AUTRE": "Un autre appareillage.",
    "5_NE_PEUX_PAS_PRECISER": "Je ne peux pas le vérifier.",
  })
  .appliesWhen(unAppareillage)
  .dependsOn(Q2_10)
  .shownUnder(Q2_10, "6_APPAREILLAGE");
