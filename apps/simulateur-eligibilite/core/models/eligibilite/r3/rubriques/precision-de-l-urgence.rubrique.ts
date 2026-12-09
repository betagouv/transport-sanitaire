import { uneUrgenceHorsCentre15 } from "../../questions/p3/conditions/urgence-hors-centre15.condition.ts";
import { given } from "../../questions/reponses.ts";
import type { Rubrique } from "./rubrique.types.ts";

type SansPrecision = undefined;

export type PrecisionDeLUrgence = {
  readonly urgence_precision?: string;
};

export const PRECISION_DE_L_URGENCE: Rubrique<PrecisionDeLUrgence> = {
  urgence_precision: uneUrgenceHorsCentre15.computeWith(
    given.question("Q3.5").answer(),
    (attestee, { value }) => (attestee ? saisie(value) : undefined),
  ),
};

function saisie(texte: string | undefined): string | SansPrecision {
  return texte?.trim() ? texte : undefined;
}
