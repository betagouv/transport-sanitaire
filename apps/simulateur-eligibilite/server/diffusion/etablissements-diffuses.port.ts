import type {
  EtablissementDiffuse,
  PremiereSimulationNotee,
} from "./etablissement-diffuse.entity.ts";

export interface EtablissementsDiffuses {
  lister(): Promise<EtablissementDiffuse[]>;
  noterLesPremieresSimulations(notes: PremiereSimulationNotee[]): Promise<void>;
}
