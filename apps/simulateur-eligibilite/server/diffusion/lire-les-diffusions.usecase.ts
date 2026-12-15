import type { EtablissementsDiffuses } from "./etablissements-diffuses.port.ts";
import type { JourDeParis } from "./jour-de-paris.vo.ts";

export type DiffusionLue = { etablissement: string; jour: JourDeParis };

export class LireLesDiffusions {
  readonly #etablissements: EtablissementsDiffuses;

  constructor(etablissements: EtablissementsDiffuses) {
    this.#etablissements = etablissements;
  }

  async execute(): Promise<DiffusionLue[]> {
    const diffuses = await this.#etablissements.lister();
    return diffuses
      .map(({ id, diffuseLe }) => ({ etablissement: id, jour: diffuseLe }))
      .sort(parEtablissement);
  }
}

function parEtablissement(a: DiffusionLue, b: DiffusionLue): number {
  return a.etablissement.localeCompare(b.etablissement, "fr", {
    numeric: true,
  });
}
