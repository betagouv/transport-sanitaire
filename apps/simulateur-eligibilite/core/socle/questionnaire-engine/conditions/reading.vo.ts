import type { ValidatedAnswer } from "../answers/validated-answers.vo.ts";
import type { LocalDateTime } from "./local-date-time.vo.ts";
import { Reads } from "./reads.vo.ts";

export type ReadAnswer = (id: string) => ValidatedAnswer;

export type Context = {
  answer: ReadAnswer;
  fait(nom: string): unknown;
  cible(nom: string): unknown;
  cibleAssuming(nom: string, fait: string): unknown;
  today(): LocalDateTime;
};

export class Reading<Of> {
  static all<Readings extends Readonly<Record<string, Reading<unknown>>>>(
    readings: Readings,
  ): Reading<ValuesOf<Readings>> {
    const entries = Object.entries(readings);
    return new Reading(
      Reads.union(...entries.map(([, reading]) => reading.reads)),
      (context) =>
        Object.fromEntries(
          entries.map(([name, reading]) => [name, reading.in(context)]),
        ) as ValuesOf<Readings>,
    );
  }

  static constant<Of>(of: Of): Reading<Of> {
    return new Reading(Reads.none(), () => of);
  }

  readonly reads: Reads;
  readonly #evaluate: (context: Context) => Of;

  constructor(reads: Reads, evaluate: (context: Context) => Of) {
    this.reads = reads;
    this.#evaluate = evaluate;
  }

  in(context: Context): Of {
    return this.#evaluate(context);
  }

  withReads(reads: Reads): Reading<Of> {
    return new Reading(reads, this.#evaluate);
  }

  compute<Computed>(compute: (value: Of) => Computed): Reading<Computed> {
    return new Reading(this.reads, (context) => compute(this.in(context)));
  }

  computeWith<Other, Computed>(
    other: Reading<Other>,
    compute: (value: Of, other: Other) => Computed,
  ): Reading<Computed> {
    return new Reading(this.reads.with(other.reads), (context) =>
      compute(this.in(context), other.in(context)),
    );
  }

  onBranch(cible: string, values: readonly unknown[]): Reading<Of> {
    const reads = Reads.onBranch(cible, values, this.reads);
    return new Reading(reads, (context) => this.in(context));
  }

  and(this: Condition, other: Condition): Condition {
    return new Reading(
      this.reads.with(other.reads),
      (context) => this.in(context) && other.in(context),
    );
  }

  or(this: Condition, other: Condition): Condition {
    return new Reading(
      this.reads.with(other.reads),
      (context) => this.in(context) || other.in(context),
    );
  }

  not(this: Condition): Condition {
    return this.compute((value) => !value);
  }
}

export type Condition = Reading<boolean>;

export type Text = string | Reading<string>;

export type ValueOf<Read> = Read extends Reading<infer Of> ? Of : never;

export type ValuesOf<Values> = {
  readonly [Name in keyof Values]: Values[Name] extends Reading<infer Of>
    ? Of
    : never;
};
