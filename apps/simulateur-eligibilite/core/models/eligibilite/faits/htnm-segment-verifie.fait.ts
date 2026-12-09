import { unFait } from "../../../socle/index.ts";
import { given } from "./lectures-des-faits.ts";
import { PAS_ENCORE_ETABLI } from "./noms.constants.ts";

export const htnmSegmentVerifie = unFait("fait_htnm_segment_verifie")
  .nonSi(
    given.question("Q2.2.1").answer().checked("5_HTNM"),
    "Le segment du HTNM hors Engagement n'est pas vérifié.",
  )
  .sinon(PAS_ENCORE_ETABLI);
