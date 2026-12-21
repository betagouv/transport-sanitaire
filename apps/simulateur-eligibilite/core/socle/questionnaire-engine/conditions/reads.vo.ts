type Branch = {
  readonly cible: string;
  readonly values: readonly unknown[];
  readonly reads: Reads;
};

type OptionRead = {
  readonly question: string;
  readonly possibleAnswer: unknown;
};

type Parts = {
  readonly questions?: readonly string[];
  readonly wholeQuestions?: readonly string[];
  readonly presenceQuestions?: readonly string[];
  readonly options?: readonly OptionRead[];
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
    return new Reads({ questions: [id], wholeQuestions: [id] });
  }

  static ofPresence(id: string): Reads {
    return new Reads({ questions: [id], presenceQuestions: [id] });
  }

  static ofPossibleAnswer(question: string, possibleAnswer: unknown): Reads {
    return new Reads({
      questions: [question],
      options: [{ question, possibleAnswer }],
    });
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
  readonly wholeQuestions: readonly string[];
  readonly presenceQuestions: readonly string[];
  readonly options: readonly OptionRead[];
  readonly faits: readonly string[];
  readonly cibles: readonly string[];
  readonly #branches: readonly Branch[];

  private constructor({
    questions = [],
    wholeQuestions = [],
    presenceQuestions = [],
    options = [],
    faits = [],
    cibles = [],
    branches = [],
  }: Parts) {
    this.wholeQuestions = wholeQuestions;
    this.presenceQuestions = presenceQuestions;
    this.options = options;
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
      wholeQuestions: union(this.wholeQuestions, other.wholeQuestions),
      presenceQuestions: union(this.presenceQuestions, other.presenceQuestions),
      options: unionOptions(this.options, other.options),
      faits: union(this.faits, other.faits),
      cibles: union(this.cibles, other.cibles),
      branches: [...this.#branches, ...other.#branches],
    });
  }

  withoutBranches(): Reads {
    const {
      questions,
      wholeQuestions,
      presenceQuestions,
      options,
      faits,
      cibles,
    } = this;
    return new Reads({
      questions,
      wholeQuestions,
      presenceQuestions,
      options,
      faits,
      cibles,
    });
  }

  flattened(): Reads {
    const inBranches = this.#branches.map(({ reads }) => reads.flattened());
    return Reads.union(this.withoutBranches(), ...inBranches);
  }
}

function union(a: readonly string[], b: readonly string[]): string[] {
  return [...new Set([...a, ...b])];
}

function unionOptions(
  a: readonly OptionRead[],
  b: readonly OptionRead[],
): OptionRead[] {
  return [
    ...a,
    ...b.filter((option) => !a.some((other) => sameOption(option, other))),
  ];
}

function sameOption(a: OptionRead, b: OptionRead): boolean {
  return a.question === b.question && a.possibleAnswer === b.possibleAnswer;
}
