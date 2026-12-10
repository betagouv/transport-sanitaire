import type {
  EtablissementRow,
  GhtRattachementRow,
  TrajetRow,
} from "./contrats.ts";

export type Enveloppe = "Article 80" | "Hors Article 80";

export type VehiculeCanonique = "Ambulance" | "Assis" | "Autre" | "Total";

export type Role = "plateforme" | "referentiel-national" | "referentiel-ght";

export interface MappingEntry {
  role: Role;
  format: string;
  location: string;
  label: string;
  plateforme: string;
  cibles: string[];
  options: Record<string, unknown>;
}

export interface AdapterOutput {
  trajets: TrajetRow[];
  etablissements?: EtablissementRow[];
  ght?: GhtRattachementRow[];
}

export interface Adapter {
  execute(): AdapterOutput;
}

type AdapterConstructor = new (
  location: string,
  entry: MappingEntry,
) => Adapter;

export type FormatRegistry = Record<string, AdapterConstructor>;
