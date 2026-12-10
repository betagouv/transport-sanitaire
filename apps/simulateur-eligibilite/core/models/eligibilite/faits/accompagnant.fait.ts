import { unFait } from "../../../socle/index.ts";
import { given } from "./lectures-des-faits.ts";

export const accompagnant = unFait("fait_accompagnant")
  .ouiSi(given.question("Q1.1").answer().is("2_AVEC_UN_PROCHE"))
  .nonSi(
    given
      .question("Q1.1")
      .answer()
      .isOneOf("1_SEUL", "3_AVEC_UN_PROFESSIONNEL"),
  )
  .sinon("Q1.1 n'est pas encore validée.");
