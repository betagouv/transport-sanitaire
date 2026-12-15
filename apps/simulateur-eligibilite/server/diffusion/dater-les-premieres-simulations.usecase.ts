import type { StartedSimulations } from "../journal/started-simulations.port.ts";
import type { EtablissementsDiffuses } from "./etablissements-diffuses.port.ts";

export type Bilan = { diffuses: number; notees: number };

export class DaterLesPremieresSimulations {
  readonly #etablissements: EtablissementsDiffuses;
  readonly #simulations: StartedSimulations;
  readonly #environment: string;

  constructor(
    etablissements: EtablissementsDiffuses,
    simulations: StartedSimulations,
    environment: string,
  ) {
    this.#etablissements = etablissements;
    this.#simulations = simulations;
    this.#environment = environment;
  }

  async execute(): Promise<Bilan> {
    const diffuses = await this.#etablissements.lister();
    if (diffuses.length === 0) return { diffuses: 0, notees: 0 };
    const simulations = await this.#simulations.reachingP1(
      diffuses.map(({ id }) => id),
      this.#environment,
    );
    const notes = diffuses.flatMap((etablissement) => {
      const note = etablissement.aNoter(simulations);
      return note ? [note] : [];
    });
    if (notes.length > 0) {
      await this.#etablissements.noterLesPremieresSimulations(notes);
    }
    return { diffuses: diffuses.length, notees: notes.length };
  }
}
