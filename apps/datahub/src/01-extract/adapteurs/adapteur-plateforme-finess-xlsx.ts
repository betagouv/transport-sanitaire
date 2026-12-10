import type { TrajetRow } from "../../contrats.ts";
import type {
  Adapter,
  AdapterOutput,
  Enveloppe,
  MappingEntry,
  VehiculeCanonique,
} from "../../types.ts";
import { Xlsx } from "./xlsx.ts";

export class AdapterPlateformeFinessXlsx implements Adapter {
  readonly #location: string;
  readonly #entry: MappingEntry;

  constructor(location: string, entry: MappingEntry) {
    this.#location = location;
    this.#entry = entry;
  }

  execute(): AdapterOutput {
    const ws = Xlsx.sheet(this.#location);
    const derniere = Xlsx.range(ws).e.r;
    const trajets: TrajetRow[] = [];
    for (let r = PREMIERE_LIGNE_DONNEES; r <= derniere; r++)
      this.#collectRow(ws, r, trajets);
    return { trajets };
  }

  #collectRow(ws: XlsxSheet, r: number, trajets: TrajetRow[]): void {
    const finess = Xlsx.str(ws, r, Xlsx.col(COLONNE_FINESS));
    if (!finess) return;
    for (const annee of ANNEES)
      this.#collectYear(ws, r, finess, annee, trajets);
  }

  #collectYear(
    ws: XlsxSheet,
    r: number,
    finess: string,
    annee: string,
    trajets: TrajetRow[],
  ): void {
    this.#add(
      trajets,
      finess,
      "Article 80",
      annee,
      "Total",
      this.#value(ws, r, COLONNES_ART80[annee]!),
    );
    this.#collectHorsArt80(ws, r, finess, annee, trajets);
  }

  #collectHorsArt80(
    ws: XlsxSheet,
    r: number,
    finess: string,
    annee: string,
    trajets: TrajetRow[],
  ): void {
    let detaille = 0;
    for (const { vehicule, colonnes } of COLONNES_HORS_DETAIL) {
      const nb = this.#value(ws, r, colonnes[annee]!);
      detaille += nb;
      this.#add(trajets, finess, "Hors Article 80", annee, vehicule, nb);
    }
    const reliquat = this.#value(ws, r, COLONNES_HORS_TOTAL[annee]!) - detaille;
    this.#add(trajets, finess, "Hors Article 80", annee, "Autre", reliquat);
  }

  #value(ws: XlsxSheet, r: number, letter: string): number {
    return Xlsx.num(ws, r, Xlsx.col(letter));
  }

  #add(
    trajets: TrajetRow[],
    finess: string,
    enveloppe: Enveloppe,
    annee: string,
    vehicule: VehiculeCanonique,
    nb: number,
  ): void {
    if (nb <= 0) return;
    trajets.push({
      role: this.#entry.role,
      source: this.#entry.label,
      plateforme: this.#entry.plateforme,
      finess_juridique: finess,
      finess_geographique: "",
      ght_libelle: "",
      enveloppe,
      annee,
      vehicule_canonique: vehicule,
      nb_trajets: nb,
    });
  }
}

const PREMIERE_LIGNE_DONNEES = 2;
const COLONNE_FINESS = "A";

const ANNEES = ["2023", "2024", "2025"] as const;

const COLONNES_ART80: Record<string, string> = {
  "2023": "C",
  "2024": "D",
  "2025": "E",
};

const COLONNES_HORS_TOTAL: Record<string, string> = {
  "2023": "F",
  "2024": "G",
  "2025": "H",
};
const COLONNES_HORS_DETAIL: {
  vehicule: VehiculeCanonique;
  colonnes: Record<string, string>;
}[] = [
  { vehicule: "Assis", colonnes: { "2023": "I", "2024": "J", "2025": "K" } },
  { vehicule: "Assis", colonnes: { "2023": "L", "2024": "M", "2025": "N" } },
  {
    vehicule: "Ambulance",
    colonnes: { "2023": "O", "2024": "P", "2025": "Q" },
  },
];

type XlsxSheet = ReturnType<typeof Xlsx.sheet>;
