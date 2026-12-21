import { unFait } from "../../../socle/index.ts";
import { PAS_ENCORE_ETABLI } from "./noms.constants.ts";

export const htnmCoupleSansEffetProuve = unFait(
  "fait_htnm_couple_sans_effet_prouve",
).sinon(PAS_ENCORE_ETABLI);
