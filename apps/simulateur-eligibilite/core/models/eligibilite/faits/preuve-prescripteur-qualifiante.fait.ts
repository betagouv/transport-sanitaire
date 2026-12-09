import { unFait } from "../../../socle/index.ts";
import { SOUS_QUESTIONS_MASQUEES } from "./noms.constants.ts";

export const preuvePrescripteurQualifiante = unFait(
  "fait_preuve_prescripteur_qualifiante",
).sinon(SOUS_QUESTIONS_MASQUEES);
