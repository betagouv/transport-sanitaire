// Les réponses du modèle de démonstration : le type de la réponse de chaque
// question, sous son identifiant, tiré des parties. Les faits, l'écran et les
// seeds les lisent par identifiant, avec `given`.

import { type AnswersOf, ReadingFactory } from "../../../socle/index.ts";
import type { Cibles } from "../cibles/noms.types.ts";
import type { Faits } from "../faits/noms.constants.ts";
import type { COMMANDE } from "./p1/partie-1.constants.ts";
import type { COMPLEMENT } from "./p2/partie-2.constants.ts";

export type Questions = AnswersOf<typeof COMMANDE> &
  AnswersOf<typeof COMPLEMENT>;

/** Les entrées des lectures du modèle, une question lue par identifiant. */
export const given = new ReadingFactory<Questions, Faits, Cibles>();
