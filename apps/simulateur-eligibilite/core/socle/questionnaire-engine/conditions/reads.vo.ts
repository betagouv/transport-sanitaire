type Branch = {
  readonly cible: string;
  readonly values: readonly unknown[];
  readonly reads: Reads;
};

type Parts = {
  readonly questions?: readonly string[];
  readonly faits?: readonly string[];
  readonly cibles?: readonly string[];
  readonly branches?: readonly Branch[];
};

export class Reads {
  static readonly #none = new Reads({});

  static none(): Reads {
    return Reads.#none;
  }

  static ofQuestion(id: string): Reads {
    return new Reads({ questions: [id] });
  }

  static ofFait(nom: string): Reads {
    return new Reads({ faits: [nom] });
  }

  static ofCible(nom: string): Reads {
    return new Reads({ cibles: [nom] });
  }

  static onBranch(
    cible: string,
    values: readonly unknown[],
    reads: Reads,
  ): Reads {
    return new Reads({ cibles: [cible], branches: [{ cible, values, reads }] });
  }

  static union(...all: readonly Reads[]): Reads {
    return all.reduce((union, reads) => union.with(reads), Reads.#none);
  }

  readonly questions: readonly string[];
  readonly faits: readonly string[];
  readonly cibles: readonly string[];
  readonly #branches: readonly Branch[];

  private constructor({
    questions = [],
    faits = [],
    cibles = [],
    branches = [],
  }: Parts) {
    this.questions = questions;
    this.faits = faits;
    this.cibles = cibles;
    this.#branches = branches;
    Object.freeze(this);
  }

  get branches(): readonly Branch[] {
    return this.#branches;
  }

  with(other: Reads): Reads {
    return new Reads({
      questions: union(this.questions, other.questions),
      faits: union(this.faits, other.faits),
      cibles: union(this.cibles, other.cibles),
      branches: [...this.#branches, ...other.#branches],
    });
  }

  withoutBranches(): Reads {
    const { questions, faits, cibles } = this;
    return new Reads({ questions, faits, cibles });
  }

  flattened(): Reads {
    const inBranches = this.#branches.map(({ reads }) => reads.flattened());
    return Reads.union(this.withoutBranches(), ...inBranches);
  }
}

function union(a: readonly string[], b: readonly string[]): string[] {
  return [...new Set([...a, ...b])];
}
