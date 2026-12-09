import { Q1_3 } from "../../p1/questions/q1-3.question.ts";
import { given, question } from "../../question.ts";
import { unRetourPenitentiaire } from "../conditions/retour-penitentiaire.condition.ts";
import { ConflitDeLieux } from "../lieux/conflit-de-lieux.service.ts";
import { Q2_1, Q2_1_G } from "./q2-1.question.ts";
import { Q2_2_1 } from "./q2-2-1.question.ts";
import { Q2_2_1_A } from "./q2-2-1-a.question.ts";
import { Q2_2_1_CADRE } from "./q2-2-1-cadre.question.ts";
import {
  Q2_13_ADMISSION_HAD,
  unDepartDeLAdmissionAPoser,
} from "./q2-13-admission-had.question.ts";
import { TRANSFERT_VERS_LA_PRISON } from "./transfert-vers-la-prison.constants.ts";

const declaree = question
  .singleChoice(
    "Q2.5",
    "Quel type de déplacement le patient doit-il effectuer ?",
  )
  .possibleAnswers({
    "1_TRANSFERT": "Un transfert entre établissements.",
    "2_AUTRE_DEPLACEMENT": "Autre déplacement",
  });

const uneSortieVersLaPrison = unRetourPenitentiaire
  .and(given.question(Q2_1_G).answer().is("2_SORTIE"))
  .and(given.question(Q2_2_1_A).answer().is("1_OUI").not());

const unTransfertAPoser = given
  .question(Q2_1)
  .answer()
  .is("9_TRANSFERT")
  .or(given.question(Q2_2_1_A).answer().is("2_NON"))
  .and(uneSortieVersLaPrison.not())
  .and(
    unDepartDeLAdmissionAPoser
      .not()
      .or(given.question(Q2_13_ADMISSION_HAD).answer().is("2_NON")),
  );

const unTransfertVersLaPrison = given
  .question(declaree)
  .answer()
  .is("1_TRANSFERT")
  .and(unRetourPenitentiaire);

export const Q2_5 = declaree
  .appliesWhen(unTransfertAPoser)
  .inconsistentWhen(unTransfertVersLaPrison, TRANSFERT_VERS_LA_PRISON)
  .inconsistentWhen(
    ...ConflitDeLieux.incoherence("transfert", {
      soins: Q1_3,
      sousType: Q2_1_G,
      situations: Q2_2_1,
      sejour: Q2_2_1_CADRE,
      enPermission: Q2_2_1_A,
      transfert: declaree,
    }),
  );
