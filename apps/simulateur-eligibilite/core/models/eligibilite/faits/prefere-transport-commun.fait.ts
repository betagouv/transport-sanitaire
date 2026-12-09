import { unFait } from "../../../socle/index.ts";
import { given } from "./lectures-des-faits.ts";

const MODE = given.question("Q1.4").answer();

export const prefereTransportCommun = unFait("fait_prefere_transport_commun")
  .nonSi(MODE.is("1_VEHICULE_PERSONNEL"))
  .ouiSi(MODE.is("2_TRANSPORTS_EN_COMMUN"))
  .nonSi(
    given.question("Q1.1").answer().is("3_AVEC_UN_PROFESSIONNEL"),
    "Q1.4 ne se pose pas : un professionnel intervient.",
  )
  .sinon("Q1.4 n'est pas encore validée.");
