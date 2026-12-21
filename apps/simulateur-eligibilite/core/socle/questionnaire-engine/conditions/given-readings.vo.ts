import type { Box, Choice } from "../answers/given-answers.vo.ts";
import type { ValidatedAnswer } from "../answers/validated-answers.vo.ts";
import type { AnyQuestions } from "../question/question.types.ts";
import { LocalDateTime } from "./local-date-time.vo.ts";
import { type Condition, type Context, Reading } from "./reading.vo.ts";
import { Reads } from "./reads.vo.ts";

export class AnswerReading<Given extends Answer> extends Reading<
  ValidatedAnswer<Given>
> {
  readonly #id: string;

  private constructor(
    id: string,
    reads: Reads,
    evaluate: (context: Context) => ValidatedAnswer<Given>,
  ) {
    super(reads, evaluate);
    this.#id = id;
  }

  static of<Given extends Answer>(id: string): AnswerReading<Given> {
    return new AnswerReading(
      id,
      Reads.ofQuestion(id),
      (context) => context.answer(id) as ValidatedAnswer<Given>,
    );
  }

  is(possibleAnswer: Choice<Given>): Condition {
    return this.#ofPossibleAnswer(possibleAnswer).compute((answer) =>
      answer.is(possibleAnswer),
    );
  }

  isOneOf(...possibleAnswers: readonly Choice<Given>[]): Condition {
    return this.compute((answer) => answer.isOneOf(...possibleAnswers));
  }

  isMissing(): Condition {
    return this.#ofPresence().compute((answer) => !answer.hasAnswer());
  }

  isPresent(): Condition {
    return this.#ofPresence().compute((answer) => answer.hasAnswer());
  }

  isValidated(): Condition {
    return this.#ofPresence().compute((answer) => answer.isValidated());
  }

  anyChecked(): Condition {
    return this.compute((answer) => answer.hasAnyChecked());
  }

  checked(box: Box<Given>): Condition {
    return this.#ofPossibleAnswer(box).compute((answer) => answer.checked(box));
  }

  offered(possibleAnswer: Choice<Given> | Box<Given>): Condition {
    return this.#ofPossibleAnswer(possibleAnswer).compute((answer) =>
      answer.offers(possibleAnswer),
    );
  }

  toDate(): DateReading {
    const date = this.compute(({ value }) =>
      LocalDateTime.parse(typeof value === "string" ? value : undefined),
    );
    return new DateReading(date.reads, (context) => date.in(context));
  }

  #ofPossibleAnswer(possibleAnswer: unknown) {
    return this.withReads(Reads.ofPossibleAnswer(this.#id, possibleAnswer));
  }

  #ofPresence() {
    return this.withReads(Reads.ofPresence(this.#id));
  }
}

export class DateReading extends Reading<LocalDateTime> {
  static today(): DateReading {
    return new DateReading(Reads.none(), (context) => context.today());
  }

  isBefore(other: DateReading): Condition {
    return this.computeWith(other, (a, b) => a.isBefore(b));
  }

  isAfter(other: DateReading): Condition {
    return this.computeWith(other, (a, b) => a.isAfter(b));
  }

  isAtOrBefore(other: DateReading): Condition {
    return this.computeWith(other, (a, b) => a.isAtOrBefore(b));
  }

  plusDays(days: number): DateReading {
    return this.shifted((date) => date.plusDays(days));
  }

  plusHours(hours: number): DateReading {
    return this.shifted((date) => date.plusHours(hours));
  }

  startOfDay(): DateReading {
    return this.shifted((date) => date.startOfDay());
  }

  private shifted(shift: (date: LocalDateTime) => LocalDateTime): DateReading {
    return new DateReading(this.reads, (context) => shift(this.in(context)));
  }
}

export type ReadFait<Of extends boolean | number | string> = {
  readonly value: Of | undefined;
  isInconnu(): boolean;
};

export type ReadCible<Of extends boolean | string> = {
  readonly value: Of | null | undefined;
  isInconnue(): boolean;
  isSansObjet(): boolean;
};

export class FaitReading<
  Read extends ReadFait<boolean | number | string>,
> extends Reading<Read> {
  static of<Read extends ReadFait<boolean | number | string>>(
    nom: string,
  ): FaitReading<Read> {
    return new FaitReading(
      Reads.ofFait(nom),
      (context) => context.fait(nom) as Read,
    );
  }

  isOui(): Condition {
    return this.compute(({ value }) => value === true);
  }

  isNon(): Condition {
    return this.compute(({ value }) => value === false);
  }

  isInconnu(): Condition {
    return this.compute((fait) => fait.isInconnu());
  }

  is(value: FaitValueOf<Read>): Condition {
    return this.compute((fait) => fait.value === value);
  }
}

export class CibleReading<
  Read extends ReadCible<boolean | string>,
  FaitNom extends string,
> extends Reading<Read> {
  readonly #nom: string;

  private constructor(nom: string, evaluate: (context: Context) => Read) {
    super(Reads.ofCible(nom), evaluate);
    this.#nom = nom;
  }

  static of<Read extends ReadCible<boolean | string>, FaitNom extends string>(
    nom: string,
  ): CibleReading<Read, FaitNom> {
    return new CibleReading(nom, (context) => context.cible(nom) as Read);
  }

  assuming(fait: FaitNom): CibleReading<Read, FaitNom> {
    const nom = this.#nom;
    return new CibleReading(
      nom,
      (context) => context.cibleAssuming(nom, fait) as Read,
    );
  }

  isOui(): Condition {
    return this.compute(({ value }) => value === true);
  }

  isNon(): Condition {
    return this.compute(({ value }) => value === false);
  }

  is(value: CibleValueOf<Read>): Condition {
    return this.compute((cible) => cible.value === value);
  }

  branch<Branched>(
    values: readonly CibleValueOf<Read>[],
    value: Reading<Branched>,
  ): Reading<Branched> {
    return value.onBranch(this.#nom, values);
  }

  isInconnue(): Condition {
    return this.compute((cible) => cible.isInconnue());
  }

  isSansObjet(): Condition {
    return this.compute((cible) => cible.isSansObjet());
  }
}

type Answer = AnyQuestions[string];

type FaitValueOf<Read> = Read extends ReadFait<infer Of> ? Of : never;
type CibleValueOf<Read> = Read extends ReadCible<infer Of> ? Of : never;
