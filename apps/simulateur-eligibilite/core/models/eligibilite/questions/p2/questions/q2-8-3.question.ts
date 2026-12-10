import { given, question } from "../../question.ts";
import { unMineurDeVingtAns } from "../conditions/permission.condition.ts";
import { Q2_8_2 } from "./q2-8-2.question.ts";

const declaree = question.date(
  "Q2.8.3",
  "Quand se termine cette première permission ?",
);

const debut = given.question(Q2_8_2).answer().toDate();
const fin = given.question(declaree).answer().toDate();

export const Q2_8_3 = declaree
  .appliesWhen(unMineurDeVingtAns)
  .inconsistentWhen(
    fin.isBefore(debut),
    "La fin de la permission ne peut pas précéder son début.",
  );
