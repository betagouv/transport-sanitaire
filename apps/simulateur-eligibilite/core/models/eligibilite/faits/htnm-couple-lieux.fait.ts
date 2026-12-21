import { Fait, Reading, unFait } from "../../../socle/index.ts";
import { PAS_ENCORE_ETABLI } from "./noms.constants.ts";

export const htnmCoupleLieux = unFait("fait_htnm_couple_lieux").vaut(
  Reading.constant(Fait.inconnu<string>(PAS_ENCORE_ETABLI)),
);
