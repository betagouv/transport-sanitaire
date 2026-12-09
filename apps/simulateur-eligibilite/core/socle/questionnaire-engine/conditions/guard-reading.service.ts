import {
  type Pipeline,
  QuestionContext,
  type SeenAnswers,
} from "../question/asked/context.vo.ts";
import type { AnyQuestions } from "../question/question.types.ts";
import type { Condition, Reading } from "./reading.vo.ts";

type Guards<Faits, Cibles> = {
  readonly pipeline: Pipeline<Faits, Cibles>;
  readonly conditions: readonly Condition[];
  readonly inconsistencies: { readonly guards: readonly Reading<unknown>[] };
  readonly requiredWhen?: Condition;
  readonly under?: { readonly conditions: readonly Condition[] };
};

export class GuardReadingService<Faits, Cibles> {
  readonly #guards: Guards<Faits, Cibles>;

  constructor(guards: Guards<Faits, Cibles>) {
    this.#guards = guards;
  }

  checkReads<Questions extends AnyQuestions>(
    seen: SeenAnswers<Questions, Cibles | undefined>,
    earlier: SeenAnswers<Questions, Cibles | undefined>,
  ): void {
    const { conditions, inconsistencies, requiredWhen, under } = this.#guards;
    const places = under?.conditions ?? [];
    for (const id of readIds([...conditions, ...places])) seen.answer(id);
    const required = requiredWhen ? [requiredWhen] : [];
    for (const id of readIds([...inconsistencies.guards, ...required]))
      earlier.answer(id);
  }

  contextOf<Questions extends AnyQuestions>(
    seen: SeenAnswers<Questions, Cibles | undefined>,
  ): QuestionContext<Questions, Cibles, Faits> {
    return new QuestionContext(seen, this.#guards.pipeline);
  }
}

function readIds(guards: readonly Reading<unknown>[]): string[] {
  return guards.flatMap((guard) => guard.reads.questions);
}
