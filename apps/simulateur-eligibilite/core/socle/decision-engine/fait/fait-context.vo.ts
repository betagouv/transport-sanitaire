import type {
  Context,
  LocalDateTime,
  ValidatedAnswer,
  ValidatedAnswers,
} from "../../questionnaire-engine/index.ts";

export class FaitContext implements Context {
  readonly #validated: ValidatedAnswers;
  readonly #faits: object;

  constructor(validated: ValidatedAnswers, faits: object) {
    this.#validated = validated;
    this.#faits = faits;
    Object.freeze(this);
  }

  answer(id: string): ValidatedAnswer {
    return this.#validated.reading()(id);
  }

  fait(nom: string): unknown {
    return (this.#faits as Readonly<Record<string, unknown>>)[nom];
  }

  cible(): never {
    throw new Error("Un fait ne lit pas de cible.");
  }

  cibleAssuming(): never {
    throw new Error("Un fait ne lit pas de cible.");
  }

  today(): LocalDateTime {
    throw new Error("Un fait ne lit pas le jour.");
  }
}
