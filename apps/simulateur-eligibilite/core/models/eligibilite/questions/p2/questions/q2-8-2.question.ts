import { given, question } from "../../question.ts";
import { unMineurDeVingtAns } from "../conditions/permission.condition.ts";
import { Q2_8_1 } from "./q2-8-1.question.ts";

const declaree = question.date(
  "Q2.8.2",
  "Quand commence la première permission ?",
);

const PREMIER_JOUR_AUTORISE = 14;
const JOUR_DE_L_HOSPITALISATION = 1;

const hospitalisation = given.question(Q2_8_1).answer().toDate();
const debut = given.question(declaree).answer().toDate();

const commenceAvantLHospitalisation = debut.isBefore(hospitalisation);

const commenceAvantLeQuatorziemeJour = debut.isBefore(
  hospitalisation.plusDays(PREMIER_JOUR_AUTORISE - JOUR_DE_L_HOSPITALISATION),
);

export const Q2_8_2 = declaree
  .appliesWhen(unMineurDeVingtAns)
  .inconsistentWhen(
    commenceAvantLHospitalisation,
    "La permission ne peut pas commencer avant le début de l’hospitalisation.",
  )
  .inconsistentWhen(
    commenceAvantLeQuatorziemeJour,
    "La première permission doit commencer au 14e jour d’hospitalisation ou après.",
  );
