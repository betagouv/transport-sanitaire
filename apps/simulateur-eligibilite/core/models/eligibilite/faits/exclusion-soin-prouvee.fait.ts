import { unFait } from "../../../socle/index.ts";
import { SOUS_QUESTIONS_MASQUEES } from "./noms.constants.ts";

export const exclusionSoinProuvee = unFait("fait_exclusion_soin_prouvee").sinon(
  SOUS_QUESTIONS_MASQUEES,
);
