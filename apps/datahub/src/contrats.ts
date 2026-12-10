import type { Enveloppe, Role, VehiculeCanonique } from "./types.ts";

export interface TrajetRow {
  role: Role;
  source: string;
  plateforme: string;
  finess_juridique: string;
  finess_geographique: string;
  ght_libelle: string;
  enveloppe: Enveloppe;
  annee: string;
  vehicule_canonique: VehiculeCanonique;
  nb_trajets: number;
}

export interface GhtRattachementRow {
  finess_juridique: string;
  ght_code: string;
  ght_libelle: string;
  region: string;
  raison_sociale: string;
}

export interface TrajetReconcilieRow {
  role: Role;
  source: string;
  plateforme: string;
  finess_juridique: string;
  finess_geographique: string;
  ght_code: string;
  ght_libelle: string;
  enveloppe: Enveloppe;
  annee: string;
  vehicule_canonique: VehiculeCanonique;
  nb_trajets: number;
}

export interface EtablissementRow {
  finess_juridique: string;
  finess_geographique: string;
  nom: string;
  ville: string;
  departement: string;
  categorie: string;
  score: number;
}

export interface EtablissementDimensionRow {
  finess_juridique: string;
  nom: string;
  ville: string;
  departement: string;
  categorie: string;
}

export interface CelluleRatio {
  annee: string;
  vehicule: VehiculeCanonique;
  plateforme: string;
  nb_plateforme: number;
  nb_reference: number;
  part: number | "";
  alerte_qualite: string;
}
