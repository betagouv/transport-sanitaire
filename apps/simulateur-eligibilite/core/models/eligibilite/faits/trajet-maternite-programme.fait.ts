import { unFait } from "../../../socle/index.ts";
import { PAS_ENCORE_ETABLI } from "./noms.constants.ts";

export const trajetMaterniteProgramme = unFait(
  "fait_trajet_maternite_programme",
).sinon(PAS_ENCORE_ETABLI);
