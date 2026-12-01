// Le circuit de prescription : un retour pénitentiaire sans indication
// médicale en sort (Q2.2.1.indication, point 33 de la v10.1.3).

import { given } from "../../question.ts";
import { Q2_2_1_INDICATION } from "../questions/q2-2-1-indication.question.ts";

/**
 * Le trajet reste dans le circuit de prescription. Hors du circuit, plus rien
 * ne se pose : c'est la condition des pages qui suivent les contextes.
 */
export const dansLeCircuit = given
  .question(Q2_2_1_INDICATION)
  .answer()
  .is("2_NON")
  .not();
