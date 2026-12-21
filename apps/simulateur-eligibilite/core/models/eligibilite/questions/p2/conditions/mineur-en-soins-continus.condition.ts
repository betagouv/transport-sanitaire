import { Q1_1 } from "../../p1/questions/q1-1.question.ts";
import { Q1_2 } from "../../p1/questions/q1-2.question.ts";
import { Q1_3 } from "../../p1/questions/q1-3.question.ts";
import { given } from "../../question.ts";

const cas = given.question(Q1_3).answer();
const unProche = given.question(Q1_1).answer().is("2_AVEC_UN_PROCHE");
const unProfessionnelAvecCritere = given
  .question(Q1_1)
  .answer()
  .is("3_AVEC_UN_PROFESSIONNEL")
  .and(given.question(Q1_2).answer().anyChecked());

export const unMineurEnSoinsContinus = cas
  .checked("8_MINEUR_SOINS_CONTINUS")
  .and(unProche.or(unProfessionnelAvecCritere));
