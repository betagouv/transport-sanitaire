import { Q2_14_MOTIF } from "../../p2/questions/q2-14.question.ts";
import { given } from "../../question.ts";
import { uneDap } from "./supports-du-complement.condition.ts";

export const unEngagementMaternite = uneDap.and(
  given.cible("cible_dap_motif_engagement_maternite").isOui(),
);

export const unHebergementDuDispositif = unEngagementMaternite.and(
  given.question(Q2_14_MOTIF).answer().checked("2_HEBERGEMENT_ENGAGEMENT"),
);
