import { given } from "../../questions/reponses.ts";
import type { Rubrique } from "./rubrique.types.ts";

export type Accident = {
  readonly tiers_oui: boolean;
  readonly tiers_non: boolean;
  readonly tiers_date?: string;
};

const casParticuliers = given.question("Q1.3").answer();
const tiersCoche = casParticuliers.checked("9_ACCIDENT_TIERS");

export const ACCIDENT: Rubrique<Accident> = {
  tiers_oui: tiersCoche,
  tiers_non: casParticuliers.offered("9_ACCIDENT_TIERS").and(tiersCoche.not()),
  tiers_date: given
    .question("Q1.3.accident_tiers_date")
    .answer()
    .compute(({ value }) => value),
};
