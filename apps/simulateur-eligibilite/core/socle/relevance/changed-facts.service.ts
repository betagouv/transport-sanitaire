import type { Reads } from "../questionnaire-engine/index.ts";

export class ChangedFacts {
  readonly #reads: ReadonlyMap<string, Reads>;
  readonly #imposed: ReadonlySet<string>;
  readonly #byQuestion = new Map<string, ReadonlySet<string>>();
  readonly #byOption = new Map<string, ReadonlySet<string>>();

  constructor(reads: ReadonlyMap<string, Reads>, imposed: ReadonlySet<string>) {
    this.#reads = reads;
    this.#imposed = imposed;
  }

  ofQuestion(id: string): ReadonlySet<string> {
    const cached = this.#byQuestion.get(id);
    if (cached) return cached;
    const changed = this.#matching((lu) => lu.questions.includes(id));
    this.#byQuestion.set(id, changed);
    return changed;
  }

  ofOption(id: string, possibleAnswer: string): ReadonlySet<string> {
    const key = `${id}|${possibleAnswer}`;
    const cached = this.#byOption.get(key);
    if (cached) return cached;
    const changed = this.#matching((lu) =>
      ChangedFacts.reaches(lu, id, possibleAnswer),
    );
    this.#byOption.set(key, changed);
    return changed;
  }

  static reaches(
    read: Pick<Reads, "wholeQuestions" | "options">,
    id: string,
    possibleAnswer: string,
  ): boolean {
    return (
      read.wholeQuestions.includes(id) ||
      read.options.some(
        (option) =>
          option.question === id && option.possibleAnswer === possibleAnswer,
      )
    );
  }

  #matching(starts: (reads: Reads) => boolean): ReadonlySet<string> {
    const changed = new Set<string>();
    for (let grew = true; grew; ) {
      grew = false;
      for (const [nom, lu] of this.#reads) {
        if (this.#imposed.has(nom) || changed.has(nom)) continue;
        if (starts(lu) || lu.faits.some((f) => changed.has(f))) {
          changed.add(nom);
          grew = true;
        }
      }
    }
    return changed;
  }
}
