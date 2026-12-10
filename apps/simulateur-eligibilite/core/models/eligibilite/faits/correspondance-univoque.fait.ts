import { unFait } from "../../../socle/index.ts";
import { SOUS_QUESTIONS_MASQUEES } from "./noms.constants.ts";

export const correspondanceUnivoque = unFait(
  "fait_correspondance_univoque",
).sinon(SOUS_QUESTIONS_MASQUEES);
