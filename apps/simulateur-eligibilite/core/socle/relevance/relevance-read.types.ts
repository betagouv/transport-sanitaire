import type { Reads } from "../questionnaire-engine/index.ts";

export type RelevanceRead = {
  readonly questions: readonly string[];
  readonly wholeQuestions: readonly string[];
  readonly options: Reads["options"];
  readonly faits: ReadonlySet<string>;
};
