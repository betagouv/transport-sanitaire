import {
  QuestionFactory,
  type ReadByObject,
  ReadingFactory,
} from "../../../socle/index.ts";
import { CIBLES_DE_LA_COMMANDE } from "../cibles/evaluation.ts";
import type { Cibles } from "../cibles/noms.types.ts";
import { CATALOGUE_DES_FAITS } from "../faits/index.ts";
import type { Faits } from "../faits/noms.constants.ts";

export const given = new ReadingFactory<ReadByObject, Faits, Cibles>();

export const question = new QuestionFactory<ReadByObject, Faits, Cibles>({
  faits: CATALOGUE_DES_FAITS,
  cibles: (faits) => CIBLES_DE_LA_COMMANDE.de(faits),
});
