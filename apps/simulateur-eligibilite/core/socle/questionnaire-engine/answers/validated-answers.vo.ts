import type { ReadAnswer } from "../conditions/reading.vo.ts";
import type {
  Answer,
  Answered,
  Answers,
  AnyQuestions,
  Validated,
} from "../question/question.types.ts";
import { QuestionId } from "../question/question-id.vo.ts";
import { type Box, type Choice, GivenAnswer } from "./given-answers.vo.ts";

export class ValidatedAnswer<
  Given extends AnyQuestions[string] = AnyQuestions[string],
> extends GivenAnswer<Given> {
  readonly #offered: readonly string[] | undefined;
  readonly #validated: boolean;

  constructor(id: string, entry: Validated[string]) {
    super(id, entry?.answer as Given | undefined);
    this.#offered = entry?.offered;
    this.#validated = entry !== undefined;
  }

  isValidated(): boolean {
    return this.#validated;
  }

  offers(possibleAnswer: Choice<Given> | Box<Given>): boolean {
    return this.#offered?.includes(possibleAnswer as string) ?? false;
  }

  offeredPossibleAnswers(): readonly (Choice<Given> | Box<Given>)[] {
    return (this.#offered ?? []) as (Choice<Given> | Box<Given>)[];
  }

  declined(box: Box<Given>): boolean {
    return this.offers(box) && !this.checked(box);
  }
}

export class ValidatedAnswers<Questions extends AnyQuestions = AnyQuestions> {
  readonly #validated: Validated<Questions>;

  constructor(validated: Validated<Questions>) {
    this.#validated = validated;
  }

  question<Given extends Answer>(
    question: Answered<Given>,
  ): ValidatedAnswer<Given>;
  question<Id extends keyof Questions & string>(
    id: Id,
  ): ValidatedAnswer<Questions[Id]>;
  question(question: string | Answered): ValidatedAnswer {
    const id = QuestionId.of(question).value;
    const validated: Validated = this.#validated;
    return new ValidatedAnswer(id, validated[id]);
  }

  reading(): ReadAnswer {
    return (id) => this.question(id);
  }

  answers(): Answers<Questions> {
    return Object.fromEntries(
      Object.entries(this.#validated).flatMap(([id, validated]) =>
        validated?.answer === undefined ? [] : [[id, validated.answer]],
      ),
    ) as Answers<Questions>;
  }

  toJSON(): Validated<Questions> {
    return this.#validated;
  }

  sameAs(other: ValidatedAnswers<Questions>): boolean {
    return canonical(this.#validated) === canonical(other.#validated);
  }
}

function canonical(value: unknown): string {
  return JSON.stringify(sorted(value));
}

function sorted(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sorted).sort();
  if (value === null || typeof value !== "object") return value;
  return Object.entries(value)
    .filter(([, entry]) => entry !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([key, entry]) => [key, sorted(entry)]);
}
