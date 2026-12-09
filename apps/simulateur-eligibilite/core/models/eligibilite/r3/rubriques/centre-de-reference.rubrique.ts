import { given } from "../../questions/reponses.ts";
import type { Rubrique } from "./rubrique.types.ts";

export type CentreDeReference = {
  readonly centre_rare: boolean;
};

export const CENTRE_DE_REFERENCE: Rubrique<CentreDeReference> = {
  centre_rare: given.question("Q3.4.a").answer().is("1_OUI"),
};
