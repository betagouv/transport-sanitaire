import { unFait } from "../../../socle/index.ts";
import { IMPOSEE_PAR_LA_DECISION } from "./noms.constants.ts";

export const p1Complete = unFait("fait_p1_complete").sinon(
  IMPOSEE_PAR_LA_DECISION,
);
