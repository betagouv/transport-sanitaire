import { Q1_3, Q1_3_A } from "../../p1/questions/q1-3.question.ts";
import { given } from "../../question.ts";

const seances = given.question(Q1_3).answer();

export const uneSeanceEtablie = seances
  .checked("3_CHIMIOTHERAPIE")
  .or(seances.checked("4_RADIOTHERAPIE"))
  .or(
    seances
      .checked("5_DIALYSE")
      .and(given.question(Q1_3_A).answer().is("1_OUI")),
  );
