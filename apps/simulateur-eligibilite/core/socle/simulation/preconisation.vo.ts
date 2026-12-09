import type { AnyCibles } from "../decision-engine/index.ts";
import type { AnyFaits } from "../model.types.ts";

export class Preconisation<Faits = AnyFaits, Cibles = AnyCibles> {
  readonly faits: Faits;
  readonly cibles: Cibles;

  constructor(faits: Faits, cibles: Cibles) {
    this.faits = faits;
    this.cibles = cibles;
    Object.freeze(this);
  }
}
