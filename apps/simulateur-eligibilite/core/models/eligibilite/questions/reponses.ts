// Les réponses du modèle : le type de la réponse de chaque question, sous
// l'identifiant que l'éditeur lui donne, tiré des parties. Les faits, R2, R3
// et les seeds les lisent ainsi, par identifiant, avec `given`.

import { type AnswersOf, ReadingFactory } from "../../../socle/index.ts";
import type { Cibles } from "../cibles/noms.constants.ts";
import type { Faits } from "../faits/noms.constants.ts";
import type { COMPLEMENT } from "./p3/partie-3.constants.ts";
import type { PARTS } from "./questionnaire.constants.ts";

export type Questions = AnswersOf<(typeof PARTS)[number] | typeof COMPLEMENT>;

/**
 * Les entrées des lectures du modèle : `given.question("Q1.1").answer()`,
 * `given.fait(nom)`, `given.cible(nom)`, `given.today()`.
 */
export const given = new ReadingFactory<Questions, Faits, Cibles>();
