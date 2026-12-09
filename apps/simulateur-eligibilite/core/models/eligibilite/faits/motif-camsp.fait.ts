import { unFait } from "../../../socle/index.ts";
import { given } from "./lectures-des-faits.ts";

export const motifCamsp = unFait("fait_motif_camsp")
  .ouiSi(given.question("Q2.2.1.b").answer().checked("6_CAMSP"))
  .nonSiEcartee(given.question("Q2.2.1.b").answer(), "6_CAMSP")
  .sinon("Q2.2.1.b n'établit pas encore le CAMSP.");
