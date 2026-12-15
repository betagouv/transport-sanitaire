import {
  cellText,
  type GristApiClient,
  type GristRow,
} from "../grist/grist-api.client.ts";
import {
  EtablissementDiffuse,
  type PremiereSimulationNotee,
} from "./etablissement-diffuse.entity.ts";
import type { EtablissementsDiffuses } from "./etablissements-diffuses.port.ts";
import { JourDeParis } from "./jour-de-paris.vo.ts";

export class EtablissementsDiffusesGrist implements EtablissementsDiffuses {
  readonly #grist: GristApiClient;

  constructor(grist: GristApiClient) {
    this.#grist = grist;
  }

  async lister(): Promise<EtablissementDiffuse[]> {
    const lignes = await this.#grist.rows(ETABLISSEMENTS);
    return lignes.flatMap(diffuse);
  }

  async noterLesPremieresSimulations(
    notes: PremiereSimulationNotee[],
  ): Promise<void> {
    await this.#grist.updateRows(
      ETABLISSEMENTS,
      notes.map(({ ligne, jour }) => ({
        id: ligne,
        fields: { [COL.premiereSimulation]: jour?.enGrist ?? null },
      })),
    );
  }
}

function diffuse({ id, fields }: GristRow): EtablissementDiffuse[] {
  const etablissement = cellText(fields[COL.id]);
  const diffusion = fields[COL.diffusion];
  const premiere = fields[COL.premiereSimulation];
  if (typeof diffusion !== "number") return [];
  if (!etablissement || etablissement === PARENT_DES_STRUCTURES) return [];
  return [
    new EtablissementDiffuse(
      id,
      etablissement,
      JourDeParis.deGrist(diffusion),
      typeof premiere === "number" ? JourDeParis.deGrist(premiere) : undefined,
    ),
  ];
}

const ETABLISSEMENTS = "Etablissements";

const COL = {
  id: "Id2",
  diffusion: "Date_premiere_diffusion",
  premiereSimulation: "Date_premiere_simulation",
} as const;

const PARENT_DES_STRUCTURES = "11";
