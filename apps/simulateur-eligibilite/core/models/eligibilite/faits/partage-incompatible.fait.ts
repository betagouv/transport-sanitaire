import { unFait } from "../../../socle/index.ts";
import { given } from "./lectures-des-faits.ts";

export const partageIncompatible = unFait("fait_partage_incompatible")
  .ouiSi(given.question("Q1.3").answer().checked("6_PARTAGE_INCOMPATIBLE"))
  .nonSi(given.question("Q1.3").answer().isPresent())
  .sinon("Q1.3 n'est pas encore validée.");
