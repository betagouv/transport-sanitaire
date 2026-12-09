import { unFait } from "../../../socle/index.ts";
import { SOUS_QUESTIONS_MASQUEES } from "./noms.constants.ts";

export const conditionsSoinVerifiees = unFait(
  "fait_conditions_soin_verifiees",
).sinon(SOUS_QUESTIONS_MASQUEES);
