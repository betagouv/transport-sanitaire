import {
  type Context,
  LocalDateTime,
  type ValidatedAnswer,
  type ValidatedAnswers,
} from "../questionnaire-engine/index.ts";

export type ResultSources = {
  readonly validated: ValidatedAnswers;
  readonly faits: unknown;
  readonly cibles: unknown;
  readonly on: Date;
};

export class ResultContext implements Context {
  readonly #sources: ResultSources;

  constructor(sources: ResultSources) {
    this.#sources = sources;
    Object.freeze(this);
  }

  answer(id: string): ValidatedAnswer {
    return this.#sources.validated.reading()(id);
  }

  fait(nom: string): unknown {
    return named(this.#sources.faits, nom);
  }

  cible(nom: string): unknown {
    return named(this.#sources.cibles, nom);
  }

  cibleAssuming(nom: string): never {
    throw new Error(
      `Un résultat ne suppose rien : il lit ${nom} telle quelle.`,
    );
  }

  today(): LocalDateTime {
    return LocalDateTime.dayInParis(this.#sources.on);
  }
}

function named(values: unknown, nom: string): unknown {
  return (values as Readonly<Record<string, unknown>>)[nom];
}
