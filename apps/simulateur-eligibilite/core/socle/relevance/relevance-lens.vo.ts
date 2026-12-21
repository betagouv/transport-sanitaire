import type { RelevanceRead } from "./relevance-read.types.ts";

export class RelevanceLens {
  readonly shown: RelevanceRead;
  readonly #empty: (id: string) => RelevanceRead;
  readonly #known = new Map<string, RelevanceRead>();

  constructor(shown: RelevanceRead, guard: (id: string) => RelevanceRead) {
    this.shown = shown;
    this.#empty = guard;
  }

  guard(id: string): RelevanceRead {
    const cached = this.#known.get(id);
    if (cached) return cached;
    const read = this.#empty(id);
    this.#known.set(id, read);
    return read;
  }
}
