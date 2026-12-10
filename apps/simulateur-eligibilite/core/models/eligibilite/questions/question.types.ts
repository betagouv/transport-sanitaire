import type { QuestionContext, ReadByObject } from "../../../socle/index.ts";
import type { Cibles } from "../cibles/noms.constants.ts";
import type { Faits } from "../faits/noms.constants.ts";

export type Inconnu = undefined;

export type Context = QuestionContext<ReadByObject, Cibles, Faits>;
