import type { Context } from "../../../core/socle/questionnaire-engine";
import type { Simulation } from "../../../core/socle/simulation";
import type { Model } from "../model.types";

export class CompletionService {
  readonly #model: Model;

  constructor(model: Model) {
    this.#model = model;
  }

  labelIn(context: Context): string | null {
    const { document, startLabel } = this.#model.core.cerfa;
    const opens =
      this.#model.core.complement.pages.length > 0 ||
      document.in(context) !== null;
    return opens ? startLabel.in(context) : null;
  }

  remainsPossible(simulation: Simulation): boolean {
    if (!simulation.isComplete()) return true;
    return this.labelIn(simulation.resultContext(new Date())) !== null;
  }
}
