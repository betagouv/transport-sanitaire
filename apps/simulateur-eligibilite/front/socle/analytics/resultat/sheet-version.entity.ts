import type { Revision } from "./revision.entity";

export class SheetVersion {
  readonly id: string;
  readonly #rank: number;
  readonly #revision: Revision;

  private constructor(rank: number, revision: Revision) {
    this.#rank = rank;
    this.#revision = revision;
    this.id = `f${rank}`;
  }

  static first(revision: Revision): SheetVersion {
    return new SheetVersion(1, revision);
  }

  of(revision: Revision): boolean {
    return this.#revision === revision;
  }

  next(revision: Revision): SheetVersion {
    return new SheetVersion(this.#rank + 1, revision);
  }
}
