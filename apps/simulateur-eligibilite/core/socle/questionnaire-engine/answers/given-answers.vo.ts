import type { AddressData } from "../question/address.vo.ts";
import type {
  Answer,
  Answered,
  Answers,
  AnyQuestions,
  Unanswered,
} from "../question/question.types.ts";
import { QuestionId } from "../question/question-id.vo.ts";

export type Choice<Given> = Given extends readonly unknown[] | AddressData
  ? never
  : Given;

export type Box<Given> = Given extends readonly (infer PossibleAnswer)[]
  ? PossibleAnswer
  : never;

export class GivenAnswer<Given extends Answer = Answer> {
  readonly id: string;

  readonly value: Given | Unanswered;

  constructor(id: string, value: Given | Unanswered) {
    this.id = id;
    this.value = value;
  }

  hasAnswer(): this is { readonly value: Given } {
    return this.value !== undefined;
  }

  is(possibleAnswer: Choice<Given>): boolean {
    return this.value === possibleAnswer;
  }

  isNot(possibleAnswer: Choice<Given>): boolean {
    return !this.is(possibleAnswer);
  }

  isOneOf(...possibleAnswers: readonly Choice<Given>[]): boolean {
    return possibleAnswers.some((possibleAnswer) => this.is(possibleAnswer));
  }

  checked(box: Box<Given>): boolean {
    return this.checkedBoxes().includes(box);
  }

  hasAnyChecked(): boolean {
    return this.checkedBoxes().length > 0;
  }

  checkedBoxes(): readonly Box<Given>[] {
    return Array.isArray(this.value) ? (this.value as Box<Given>[]) : [];
  }
}

export class GivenAnswers<Questions extends AnyQuestions = AnyQuestions> {
  constructor(answers: Answers<Questions>) {
    RAW.set(this, answers);
  }

  question<Given extends Answer>(question: Answered<Given>): GivenAnswer<Given>;
  question<Id extends keyof Questions & string>(
    id: Id,
  ): GivenAnswer<Questions[Id]>;
  question(question: string | Answered): GivenAnswer {
    const id = QuestionId.of(question).value;
    const answers: Answers = answersOf(this);
    return new GivenAnswer(id, answers[id]);
  }
}

export function answersOf<Questions extends AnyQuestions>(
  given: GivenAnswers<Questions>,
): Answers<Questions> {
  return RAW.get(given) as Answers<Questions>;
}

const RAW = new WeakMap<object, Answers>();
