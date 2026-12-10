import type { AnswersOf } from "../../../socle/index.ts";
import type { COMMANDE } from "./p1/partie-1.constants.ts";
import type { COMPLEMENT } from "./p2/partie-2.constants.ts";

export type Questions = AnswersOf<typeof COMMANDE> &
  AnswersOf<typeof COMPLEMENT>;
