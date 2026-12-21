import { unFait } from "../../../socle/index.ts";
import { PAS_ENCORE_ETABLI } from "./noms.constants.ts";

export const transfertInteretablissementsHospitalise = unFait(
  "fait_transfert_interetablissements_hospitalise",
).sinon(PAS_ENCORE_ETABLI);
