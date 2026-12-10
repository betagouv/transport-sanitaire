import { given } from "../../questions/reponses.ts";
import type { Rubrique } from "./rubrique.types.ts";

export type Exoneration = {
  readonly exoneration_oui: boolean;
  readonly exoneration_non: boolean;
};

const cas = given.question("Q3.7").answer();

export const EXONERATION: Rubrique<Exoneration> = {
  exoneration_oui: cas.compute(
    (coches) => coches.hasAnyChecked() && !coches.checked("7_AUCUN"),
  ),
  exoneration_non: cas.checked("7_AUCUN"),
};
