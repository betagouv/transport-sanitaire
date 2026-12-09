import type { AnyCibles, CibleValues } from "../decision-engine/index.ts";
import type { SimulationModel } from "../model.types.ts";
import type { Answers, AnyQuestions } from "../questionnaire-engine/index.ts";
import { PreconisationService } from "./preconisation.service.ts";

export type Seed<
  Questions extends AnyQuestions = AnyQuestions,
  Cibles extends AnyCibles = AnyCibles,
> = {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly answers: Answers<Questions>;
  readonly expected: Partial<CibleValues<Cibles>>;
};

type SeedMismatch = {
  readonly cible: string;
  readonly expected: unknown;
  readonly actual: unknown;
};

export type SeedEvaluation = {
  readonly cibles: AnyCibles;
  readonly mismatches: readonly SeedMismatch[];
};

export class EvaluateASeed {
  readonly #preconisation: PreconisationService;

  constructor(model: SimulationModel) {
    this.#preconisation = new PreconisationService(model);
  }

  execute(seed: Seed): SeedEvaluation {
    const { cibles } = this.#preconisation.ofAnswers(seed.answers);
    const mismatches = Object.entries(seed.expected)
      .map(([cible, expected]) => ({
        cible,
        expected,
        actual: cibles[cible]?.value,
      }))
      .filter(({ expected, actual }) => actual !== expected);
    return { cibles, mismatches };
  }
}
