import { unFait } from "../../../socle/index.ts";
import { PAS_ENCORE_ETABLI } from "./noms.constants.ts";

export const niveauBariatriqueDeclare = unFait(
  "fait_niveau_bariatrique_declare",
).sinon(PAS_ENCORE_ETABLI);
