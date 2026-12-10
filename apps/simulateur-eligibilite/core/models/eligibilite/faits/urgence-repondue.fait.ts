import { unFait } from "../../../socle/index.ts";
import { given, URGENCE_EN_ATTENTE } from "./lectures-des-faits.ts";

export const urgenceRepondue = unFait("fait_urgence_repondue")
  .ouiSi(given.question("Q2.3.4").answer().isOneOf("1_OUI", "2_NON"))
  .sinon(URGENCE_EN_ATTENTE);
