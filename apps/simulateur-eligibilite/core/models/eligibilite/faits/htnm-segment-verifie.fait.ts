import { unFait } from "../../../socle/index.ts";
import { PAS_ENCORE_ETABLI } from "./noms.constants.ts";

export const htnmSegmentVerifie = unFait("fait_htnm_segment_verifie").sinon(
  `Fait historique : ${PAS_ENCORE_ETABLI}`,
);
