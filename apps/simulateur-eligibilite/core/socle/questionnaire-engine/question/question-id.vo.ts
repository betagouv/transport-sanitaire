import type { Answered } from "./question.types.ts";

export class QuestionId {
  readonly value: string;

  private constructor(value: string) {
    this.value = value;
    Object.freeze(this);
  }

  static of(question: string | Answered): QuestionId {
    return new QuestionId(
      typeof question === "string" ? question : question.id,
    );
  }

  equals(other: QuestionId): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}
