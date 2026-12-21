import { unFait } from "../../../socle/index.ts";
import { PAS_ENCORE_ETABLI } from "./noms.constants.ts";

export const transfertInteretablissementsDefinitif = unFait(
  "fait_transfert_interetablissements_definitif",
).sinon(PAS_ENCORE_ETABLI);
