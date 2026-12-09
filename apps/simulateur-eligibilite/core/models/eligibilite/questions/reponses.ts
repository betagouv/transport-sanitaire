import { ReadingFactory } from "../../../socle/index.ts";
import type { Cibles } from "../cibles/noms.constants.ts";
import type { Faits } from "../faits/noms.constants.ts";
import type { Questions } from "./reponses.types.ts";

export const given = new ReadingFactory<Questions, Faits, Cibles>();
