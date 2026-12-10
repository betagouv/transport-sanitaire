import { unFait } from "../../../socle/index.ts";
import { SOUS_QUESTIONS_MASQUEES } from "./noms.constants.ts";

export const prestationNonCouverteDeclaree = unFait(
  "fait_prestation_non_couverte_declaree",
).sinon(SOUS_QUESTIONS_MASQUEES);
