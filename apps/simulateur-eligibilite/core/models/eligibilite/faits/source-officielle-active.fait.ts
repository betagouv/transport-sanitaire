import { unFait } from "../../../socle/index.ts";
import { SOUS_QUESTIONS_MASQUEES } from "./noms.constants.ts";

export const sourceOfficielleActive = unFait(
  "fait_source_officielle_active",
).sinon(SOUS_QUESTIONS_MASQUEES);
