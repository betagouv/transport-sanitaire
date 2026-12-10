import { unFait } from "../../../socle/index.ts";
import { given } from "./lectures-des-faits.ts";

const LIGNE_REGULIERE = given.question("Q2.3.2").answer();

export const avionBateauLigne = unFait("fait_avion_bateau_ligne")
  .ouiSi(LIGNE_REGULIERE.is(true))
  .nonSi(LIGNE_REGULIERE.is(false))
  .sinon("Q2.3.2 n'est pas encore validée.");
