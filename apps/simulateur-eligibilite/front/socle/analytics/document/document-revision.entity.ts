import type { Revision } from "../resultat/revision.entity";

export class DocumentRevision {
  readonly id: string;
  readonly #rank: number;
  readonly #revision: Revision;

  private constructor(rank: number, revision: Revision) {
    this.#rank = rank;
    this.#revision = revision;
    this.id = `dr${rank}`;
  }

  static first(revision: Revision): DocumentRevision {
    return new DocumentRevision(1, revision);
  }

  of(revision: Revision): boolean {
    return this.#revision === revision;
  }

  next(revision: Revision): DocumentRevision {
    return new DocumentRevision(this.#rank + 1, revision);
  }
}
