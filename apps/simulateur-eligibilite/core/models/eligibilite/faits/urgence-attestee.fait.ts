import { unFait } from "../../../socle/index.ts";
import { given, URGENCE_EN_ATTENTE } from "./lectures-des-faits.ts";

const URGENCE = given.question("Q2.3.4").answer();

export const urgenceAttestee = unFait("fait_urgence_attestee")
  .ouiSi(URGENCE.is("1_OUI"))
  .nonSi(URGENCE.is("2_NON"))
  .sinon(URGENCE_EN_ATTENTE);
