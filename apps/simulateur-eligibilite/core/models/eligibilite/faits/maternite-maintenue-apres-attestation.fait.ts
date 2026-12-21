import { unFait } from "../../../socle/index.ts";
import { PAS_ENCORE_ETABLI } from "./noms.constants.ts";

export const materniteMaintenueApresAttestation = unFait(
  "fait_maternite_maintenue_apres_attestation",
).sinon(PAS_ENCORE_ETABLI);
