import type { AnswersOf } from "../../../socle/index.ts";
import type { COMPLEMENT } from "./p3/partie-3.constants.ts";
import type { PARTS } from "./questionnaire.constants.ts";

export type Questions = AnswersOf<(typeof PARTS)[number] | typeof COMPLEMENT>;
