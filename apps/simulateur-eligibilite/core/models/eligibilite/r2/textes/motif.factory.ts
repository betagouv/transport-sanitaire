// Le motif d'une entrée du catalogue (`motif.types.ts`).

import type { Motif } from "./motif.types.ts";

export class MotifFactory {
  /**
   * Le motif d'une entrée du catalogue, sans son texte : celui-ci garde ses
   * repères, que seul le lexique remplit.
   */
  static de({ id }: Motif): Motif {
    return { id };
  }
}
