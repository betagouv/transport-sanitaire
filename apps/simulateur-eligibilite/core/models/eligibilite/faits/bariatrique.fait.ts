import { unFait } from "../../../socle/index.ts";
import { given } from "./lectures-des-faits.ts";

export const bariatrique = unFait("fait_bariatrique")
  .ouiSi(given.question("Q1.3").answer().checked("1_FORTE_CORPULENCE"))
  .nonSi(given.question("Q1.3").answer().isPresent())
  .sinon("Q1.3 n'est pas encore validée.");
