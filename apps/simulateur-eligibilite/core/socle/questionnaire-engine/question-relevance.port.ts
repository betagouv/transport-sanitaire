import type {
  Question,
  SeenCibles,
  Validated,
} from "./question/question.types.ts";

export type RelevancePlace = {
  readonly validated: Validated;
  readonly pending: readonly string[];
  readonly cibles?: SeenCibles;
};

export interface QuestionRelevance {
  matters(question: Question, place: RelevancePlace): boolean;
}
