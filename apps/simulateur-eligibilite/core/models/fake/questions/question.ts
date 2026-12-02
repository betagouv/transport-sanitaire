// Les constructeurs des questions du modèle de démonstration. Chaque question
// porte ses réponses possibles. Les conditions lisent ses faits, et les cibles
// que ses règles en tirent (`question/asked/context.vo.ts`).
//
// Une question lit celles d'avant par leur objet : `given.question(BOISSON)`.
// Le type `Questions` se tire des parties (`reponses.ts`) : le lire ici
// tournerait en rond.

import {
  QuestionFactory,
  type ReadByObject,
  ReadingFactory,
} from "../../../socle/index.ts";
import { CIBLES_DE_LA_COMMANDE } from "../cibles/evaluation.ts";
import type { Cibles } from "../cibles/noms.types.ts";
import { CATALOGUE_DES_FAITS } from "../faits/index.ts";
import type { Faits } from "../faits/noms.constants.ts";

/** Les entrées des conditions du modèle de démonstration. */
export const given = new ReadingFactory<ReadByObject, Faits, Cibles>();

export const question = new QuestionFactory<ReadByObject, Faits, Cibles>({
  faits: CATALOGUE_DES_FAITS,
  cibles: (faits) => CIBLES_DE_LA_COMMANDE.de(faits),
});
