import type {
  Answer,
  Unanswered,
} from "../../../core/socle/questionnaire-engine";

type NoCounter = undefined;

export type CounterOf = (
  question: string,
  text: string,
) =>
  | {
      readonly text?: string;
      readonly error?: string;
      readonly pending?: boolean;
      readonly retry?: () => void;
    }
  | NoCounter;

export class CountATextService {
  readonly #counterOf: CounterOf | undefined;

  constructor(counterOf: CounterOf | undefined) {
    this.#counterOf = counterOf;
  }

  of(question: string, answer: Answer | Unanswered) {
    const counter = this.#counterOf?.(
      question,
      typeof answer === "string" ? answer : "",
    );
    return {
      text: counter?.text,
      errors: counter?.error ? [counter.error] : [],
      pending: counter?.pending,
      retry: counter?.retry,
    };
  }
}
