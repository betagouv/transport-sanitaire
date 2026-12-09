import { given, question } from "../../question.ts";
import { brancheDecisive } from "../conditions/branche.condition.ts";
import { Q2_2_1 } from "./q2-2-1.question.ts";

const situations = given.question(Q2_2_1).answer();
const unExamen = situations.checked("14_EXAMEN_MATERNITE");
const uneMaternite = unExamen.or(
  situations.checked("15_HEBERGEMENT_MATERNITE"),
);

export const Q2_14_TRAJET = question
  .singleChoice(
    "Q2.14.trajet",
    "Quel déplacement évaluez-vous dans cette simulation ?",
  )
  .possibleAnswers({
    "1_ENGAGEMENT_MATERNITE": "Le déplacement lié à Engagement maternité",
    "2_HTNM_HORS_MATERNITE":
      "Le déplacement lié à un HTNM hors Engagement maternité",
    "3_DEUX_TRAJETS": "Il s’agit de deux déplacements différents",
  })
  .mattersWhile(uneMaternite.and(situations.checked("5_HTNM")))
  .possibleAnswer("3_DEUX_TRAJETS", (possibleAnswer) =>
    possibleAnswer
      .blocks("Ces deux déplacements nécessitent deux simulations distinctes.")
      .offersRestart(),
  );

const unEloignementAPoser = uneMaternite
  .and(given.question(Q2_14_TRAJET).answer().is("2_HTNM_HORS_MATERNITE").not())
  .and(brancheDecisive);

export const Q2_14_ELOIGNEMENT = question
  .multipleChoice(
    "Q2.14.eloignement",
    "Quelle situation d’éloignement concerne la patiente ?",
  )
  .possibleAnswers({
    "1_PLUS_DE_QUARANTE_CINQ_MINUTES":
      "Sa résidence se situe à plus de 45 minutes de trajet motorisé, dans les conditions habituelles, de la maternité la plus proche adaptée à son état de santé.",
    "2_COMMUNE_DESIGNEE_PAR_L_ARS":
      "Sa commune bénéficie d’une éligibilité définie par l’Agence Régionale de Santé (ARS) en raison de circonstances pouvant entraîner un éloignement supérieur à 45 minutes à la date prévue d’accouchement, notamment les conditions climatiques ou de circulation.",
    "3_AUCUNE": "Aucune de ces conditions.",
  })
  .mattersWhile(unEloignementAPoser)
  .exclusive("3_AUCUNE");

const unMotifAPoser = unEloignementAPoser
  .and(unExamen.not())
  .and(given.question(Q2_14_ELOIGNEMENT).answer().checked("3_AUCUNE").not());

export const Q2_14_MOTIF = question
  .multipleChoice("Q2.14.motif", "Quel motif concerne le déplacement évalué ?")
  .possibleAnswers({
    "2_HEBERGEMENT_ENGAGEMENT":
      "Un séjour dans un hébergement temporaire non médicalisé organisé dans le cadre du dispositif Engagement maternité.",
    "3_AUCUNE": "Aucune de ces conditions.",
  })
  .mattersWhile(unMotifAPoser)
  .exclusive("3_AUCUNE");
