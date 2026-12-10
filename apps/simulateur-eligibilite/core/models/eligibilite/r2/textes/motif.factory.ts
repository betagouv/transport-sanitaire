import type { Motif } from "./motif.types.ts";

export class MotifFactory {
  static de({ id }: Motif): Motif {
    return { id };
  }
}
