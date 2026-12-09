import type { MissingFact, NotApplicable } from "./absences.types.ts";

type Value = boolean | string;

export type AnyCibles = Readonly<Record<string, Cible>>;

export class Cible<Of extends Value = Value> {
  readonly value: Of | NotApplicable | MissingFact;

  private constructor(value: Of | NotApplicable | MissingFact) {
    this.value = value;
    Object.freeze(this);
  }

  static of<Of extends Value>(
    value: Of | NotApplicable | MissingFact,
  ): Cible<Of> {
    return new Cible(value);
  }

  static valuesOf<Cibles extends Readonly<Record<string, Cible>>>(
    cibles: Cibles,
  ): CibleValues<Cibles> {
    return Object.fromEntries(
      Object.entries(cibles).map(([nom, cible]) => [nom, cible.value]),
    ) as CibleValues<Cibles>;
  }

  isOui(this: Cible<boolean>): boolean {
    return this.value === true;
  }

  isNon(this: Cible<boolean>): boolean {
    return this.value === false;
  }

  is(this: Cible<string>, valeur: Of): boolean {
    return this.value === valeur;
  }

  isInconnue(): boolean {
    return this.value === undefined;
  }

  isSansObjet(): boolean {
    return this.value === null;
  }

  toJSON(): Of | NotApplicable | MissingFact {
    return this.value;
  }
}

export type CibleValues<Cibles> = {
  readonly [Nom in keyof Cibles]: Cibles[Nom] extends Cible<infer Of>
    ? Of | NotApplicable | MissingFact
    : never;
};
