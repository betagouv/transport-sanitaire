// Le port de la pertinence : ce que le parcours des questions attend pour
// savoir si une question se pose encore. Le module `relevance` en est
// l'adaptateur : il le dit d'après le graphe de décision, que ce moteur ne
// connaît pas.

import type {
  Question,
  SeenCibles,
  Validated,
} from "./question/question.types.ts";

/** Où une question se pose. */
export type RelevancePlace = {
  /** Les questions validées avant elle. */
  readonly validated: Validated;
  /** Celles d'avant elle qui se posent et attendent leur réponse. */
  readonly pending: readonly string[];
  /** Les cibles figées au verrou, après lui. */
  readonly cibles?: SeenCibles;
};

/** Ce qu'une question change de ce qui compte. */
export interface QuestionRelevance {
  /** Cette question, à cette place, peut-elle changer ce qui compte ? */
  matters(question: Question, place: RelevancePlace): boolean;
}
