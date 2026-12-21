import {
  answersOf,
  type GivenAnswers,
} from "../../answers/given-answers.vo.ts";
import { OpenActions } from "../../answers/open-actions.vo.ts";
import type {
  ValidatedAnswer,
  ValidatedAnswers,
} from "../../answers/validated-answers.vo.ts";
import { LocalDateTime } from "../../conditions/local-date-time.vo.ts";
import type { Context, ReadAnswer } from "../../conditions/reading.vo.ts";
import { QuestionnaireDeclarationError } from "../../questionnaire-declaration.error.ts";
import type { AnyQuestions, SeenCibles } from "../question.types.ts";

export type SeenAnswers<
  Questions extends AnyQuestions = AnyQuestions,
  Cibles = SeenCibles | undefined,
> = {
  readonly answers: GivenAnswers<Questions>;
  readonly validated: ValidatedAnswers<Questions>;
  readonly cibles: Cibles;
  readonly answer: ReadAnswer;
};

type FaitsOf<Faits> = {
  read(validated: ValidatedAnswers): Faits;
  assuming(faits: Faits, fait: string): Faits;
};

type CiblesOf<Faits = unknown, Cibles = unknown> = (faits: Faits) => Cibles;

export type Pipeline<Faits, Cibles> = {
  readonly faits?: FaitsOf<Faits>;
  readonly cibles?: CiblesOf<Faits, Cibles>;
};

export class QuestionContext<
  Questions extends AnyQuestions = AnyQuestions,
  Cibles = SeenCibles | undefined,
  Faits = unknown,
> implements Context
{
  readonly answers: GivenAnswers<Questions>;
  readonly validated: ValidatedAnswers<Questions>;
  readonly #seen: SeenAnswers<Questions, Cibles | undefined>;
  readonly #pipeline: Pipeline<Faits, Cibles>;
  #faits?: { readonly value: Faits };
  #cibles?: { readonly value: Cibles };

  constructor(
    seen: SeenAnswers<Questions, Cibles | undefined>,
    pipeline: Pipeline<Faits, Cibles>,
  ) {
    this.answers = seen.answers;
    this.validated = seen.validated;
    this.#seen = seen;
    this.#pipeline = pipeline;
  }

  get faits(): Faits {
    this.#faits ??= { value: this.#faitsOfValidated() };
    return this.#faits.value;
  }

  get cibles(): Cibles {
    this.#cibles ??= { value: this.#ciblesOfFaits() };
    return this.#cibles.value;
  }

  answer(id: string): ValidatedAnswer {
    return this.#seen.answer(id);
  }

  actionOpen(question: string, action: string): boolean {
    return OpenActions.isOpen(answersOf(this.answers), question, action);
  }

  fait(nom: string): unknown {
    return named(this.faits, nom);
  }

  cible(nom: string): unknown {
    return named(this.cibles, nom);
  }

  cibleAssuming(nom: string, fait: string): unknown {
    const { faits, cibles } = this.#pipeline;
    if (!cibles) throw noCibles();
    if (!faits) throw noFaits();
    return named(cibles(faits.assuming(this.faits, fait)), nom);
  }

  today(): LocalDateTime {
    return LocalDateTime.dayInParis(new Date());
  }

  #faitsOfValidated(): Faits {
    const { faits } = this.#pipeline;
    if (!faits) throw noFaits();
    return faits.read(this.validated);
  }

  #ciblesOfFaits(): Cibles {
    const { cibles } = this.#pipeline;
    if (this.#seen.cibles !== undefined || !cibles)
      return this.#seen.cibles as Cibles;
    return cibles(this.faits);
  }
}

function named(values: unknown, nom: string): unknown {
  return (values as Readonly<Record<string, unknown>>)[nom];
}

function noFaits(): QuestionnaireDeclarationError {
  return new QuestionnaireDeclarationError(
    "Cette question ne connaît pas ses faits : déclare-la par les constructeurs de son modèle.",
  );
}

function noCibles(): QuestionnaireDeclarationError {
  return new QuestionnaireDeclarationError(
    "Ce modèle n'a pas de règles : il n'a pas de cibles.",
  );
}
