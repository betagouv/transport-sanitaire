import { unFait } from "../../../socle/index.ts";
import { SOUS_QUESTIONS_MASQUEES } from "./noms.constants.ts";

export const preuvePrestationAbsente = unFait(
  "fait_preuve_prestation_absente",
).sinon(SOUS_QUESTIONS_MASQUEES);
