import type {
  Answer,
  Unanswered,
} from "../../../core/socle/questionnaire-engine";

type NoCounter = undefined;

export type CounterOf = (
  question: string,
  text: string,
) => { readonly text: string; readonly error?: string } | NoCounter;

export class CountATextService {
  readonly #counterOf: CounterOf | undefined;

  constructor(counterOf: CounterOf | undefined) {
    this.#counterOf = counterOf;
  }

  of(
    question: string,
    answer: Answer | Unanswered,
  ): { readonly text?: string; readonly errors: readonly string[] } {
    const counter = this.#counterOf?.(
      question,
      typeof answer === "string" ? answer : "",
    );
    return {
      text: counter?.text,
      errors: counter?.error ? [counter.error] : [],
    };
  }
}
