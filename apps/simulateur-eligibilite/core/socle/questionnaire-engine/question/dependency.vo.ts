import type {
  Answer,
  AnyQuestions,
  QuestionRef,
  Unanswered,
} from "./question.types.ts";
import { QuestionId } from "./question-id.vo.ts";

export type DependsOn<Questions extends AnyQuestions> =
  | QuestionRef<Questions>
  | {
      readonly question: QuestionRef<Questions>;
      readonly possibleAnswers: readonly string[];
    };

export class Dependency {
  static of<Questions extends AnyQuestions>(
    dependsOn: DependsOn<Questions>,
  ): Dependency {
    if (typeof dependsOn === "string" || !("question" in dependsOn)) {
      return new Dependency(QuestionId.of(dependsOn).value);
    }
    return new Dependency(
      QuestionId.of(dependsOn.question).value,
      dependsOn.possibleAnswers,
    );
  }

  readonly id: string;
  readonly possibleAnswers?: readonly string[];

  private constructor(id: string, possibleAnswers?: readonly string[]) {
    this.id = id;
    if (possibleAnswers) this.possibleAnswers = possibleAnswers;
    Object.freeze(this);
  }

  restrictedToPossibleAnswers(
    answer: Answer | Unanswered,
  ): Answer | Unanswered {
    const { possibleAnswers } = this;
    if (!possibleAnswers) return answer;
    const values = Array.isArray(answer) ? answer : [answer];
    return values.filter(
      (value): value is string =>
        typeof value === "string" && possibleAnswers.includes(value),
    );
  }
}
