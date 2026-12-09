import type { Motif } from "../textes/motif.types.ts";

export type ElementDuPourquoi = {
  readonly titre?: string;
  readonly paragraphes: readonly string[];
};

export type TexteDuPrescripteur = {
  readonly titre: string;
  readonly introduction?: string;
  readonly pourquoi?: {
    readonly titre: string;
    readonly elements: readonly ElementDuPourquoi[];
  };
  readonly questions: readonly string[];
  readonly actions: readonly string[];
  readonly avertissement?: string;
  readonly motifs?: readonly Motif[];
};
