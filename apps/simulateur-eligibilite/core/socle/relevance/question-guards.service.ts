import { type Question, Reads } from "../questionnaire-engine/index.ts";

export class QuestionGuards {
  readonly #byQuestion: ReadonlyMap<string, Reads>;

  static of(questions: readonly Question[]): QuestionGuards {
    const guards = new Map<string, Reads>();
    for (const question of questions) {
      const reads = Reads.union(
        guards.get(question.id) ?? Reads.none(),
        question.guardReads,
        question.inconsistencyReads ?? Reads.none(),
        question.requirementReads ?? Reads.none(),
      );
      guards.set(question.id, reads.flattened());
    }
    return new QuestionGuards(guards);
  }

  private constructor(byQuestion: ReadonlyMap<string, Reads>) {
    this.#byQuestion = byQuestion;
  }

  of(question: string): Reads {
    return this.#byQuestion.get(question) ?? Reads.none();
  }
}
