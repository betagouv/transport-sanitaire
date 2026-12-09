import { unFait } from "../../../socle/index.ts";
import { given } from "./communs.ts";

export const convocationEcartee = unFait("fait_convocation_ecartee")
  .ouiSi(
    given.fait("fait_convocation").isNon(),
    "La convocation est écartée pour ce trajet.",
  )
  .sinon("Aucune preuve n'écarte la convocation.");
