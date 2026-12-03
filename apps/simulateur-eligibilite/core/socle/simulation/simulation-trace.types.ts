// La trace d'une simulation, telle que l'outil de debug l'affiche.

import type {
  Answers,
  Page,
  Validated,
} from "../questionnaire-engine/index.ts";
import type { Preconisation } from "./preconisation.vo.ts";

/** Les pages affichées, les réponses, les questions validées, la préconisation. */
export type SimulationTrace = Preconisation & {
  readonly pages: readonly Page[];
  readonly answers: Answers;
  readonly validated: Validated;
};
