// Les lectures des réponses du modèle (`reponses.types.ts`) : les faits, R2, R3
// et les seeds les lisent par identifiant, avec `given`.

import { ReadingFactory } from "../../../socle/index.ts";
import type { Cibles } from "../cibles/noms.constants.ts";
import type { Faits } from "../faits/noms.constants.ts";
import type { Questions } from "./reponses.types.ts";

/**
 * Les entrées des lectures du modèle : `given.question("Q1.1").answer()`,
 * `given.fait(nom)`, `given.cible(nom)`, `given.today()`.
 */
export const given = new ReadingFactory<Questions, Faits, Cibles>();
