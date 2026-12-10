import type { TrajetRow } from "../../contrats.ts";
import type {
  Adapter,
  AdapterOutput,
  Enveloppe,
  MappingEntry,
  VehiculeCanonique,
} from "../../types.ts";
import { Xlsx } from "./xlsx.ts";

export class AdapterPlateformeGhtXlsx implements Adapter {
  readonly #location: string;
  readonly #entry: MappingEntry;

  constructor(location: string, entry: MappingEntry) {
    this.#location = location;
    this.#entry = entry;
  }

  execute(): AdapterOutput {
    const ws = Xlsx.sheet(this.#location);
    const trajets: TrajetRow[] = [];
    for (const groupe of this.#grouper(ws))
      this.#collectGroupe(ws, groupe, trajets);
    return { trajets };
  }

  #grouper(ws: XlsxSheet): Groupe[] {
    const groupes: Groupe[] = [];
    const derniere = Xlsx.range(ws).e.r;
    for (let r = PREMIERE_LIGNE_DONNEES; r <= derniere; r++)
      this.#classer(ws, r, groupes);
    return groupes;
  }

  #classer(ws: XlsxSheet, r: number, groupes: Groupe[]): void {
    const libelle = Xlsx.str(ws, r, COLONNE_LIBELLE);
    if (!libelle || libelle.toLowerCase() === LIBELLE_LIGNE_TOTAL) return;
    const fille = PREFIXE_FILLE.test(libelle);
    if (fille)
      groupes.at(-1)?.filles.push({ r, finess: this.#finess(libelle) });
    else groupes.push({ r, libelle, filles: [] });
  }

  #finess(libelle: string): string {
    return FINESS_EN_FIN.exec(libelle)?.[1] ?? "";
  }

  #collectGroupe(ws: XlsxSheet, groupe: Groupe, trajets: TrajetRow[]): void {
    if (groupe.filles.length === 0) {
      this.#collectLigne(
        ws,
        groupe.r,
        this.#cleLibelle(groupe.libelle),
        trajets,
      );
      return;
    }
    for (const fille of groupe.filles)
      this.#collectLigne(
        ws,
        fille.r,
        this.#cleDeLaFilleOuDuParentSansFiness(groupe, fille),
        trajets,
      );
    if (!this.#fillesOntUnDetailVehicule(ws, groupe))
      this.#collectVehicules(
        ws,
        groupe.r,
        this.#cleLibelle(groupe.libelle),
        trajets,
      );
  }

  #collectLigne(
    ws: XlsxSheet,
    r: number,
    cle: Cle,
    trajets: TrajetRow[],
  ): void {
    for (const annee of ANNEES)
      this.#add(
        trajets,
        cle,
        "Article 80",
        annee,
        "Total",
        this.#value(ws, r, COLONNES_ART80_TOTAL[annee]!),
      );
    this.#collectVehicules(ws, r, cle, trajets);
  }

  #collectVehicules(
    ws: XlsxSheet,
    r: number,
    cle: Cle,
    trajets: TrajetRow[],
  ): void {
    for (const annee of ANNEES)
      for (const { vehicule, colonnes } of COLONNES_HORS_ART80)
        this.#add(
          trajets,
          cle,
          "Hors Article 80",
          annee,
          vehicule,
          this.#value(ws, r, colonnes[annee]!),
        );
  }

  #fillesOntUnDetailVehicule(ws: XlsxSheet, groupe: Groupe): boolean {
    return groupe.filles.some((f) =>
      COLONNES_HORS_ART80.some(({ colonnes }) =>
        ANNEES.some((a) => this.#value(ws, f.r, colonnes[a]!) > 0),
      ),
    );
  }

  #cleLibelle(libelle: string): Cle {
    return { finess_juridique: "", ght_libelle: libelle };
  }

  #cleDeLaFilleOuDuParentSansFiness(groupe: Groupe, fille: Fille): Cle {
    if (fille.finess)
      return { finess_juridique: fille.finess, ght_libelle: "" };
    console.log(
      `extract ${this.#entry.label.padEnd(20)} : fille sans finess ligne ${fille.r + 1}, rattachée au libellé parent`,
    );
    return this.#cleLibelle(groupe.libelle);
  }

  #value(ws: XlsxSheet, r: number, letter: string): number {
    return Xlsx.num(ws, r, Xlsx.col(letter));
  }

  #add(
    trajets: TrajetRow[],
    cle: Cle,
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
      finess_juridique: cle.finess_juridique,
      finess_geographique: "",
      ght_libelle: cle.ght_libelle,
      enveloppe,
      annee,
      vehicule_canonique: vehicule,
      nb_trajets: nb,
    });
  }
}

const PREMIERE_LIGNE_DONNEES = 3;
const COLONNE_LIBELLE = 0;
const LIBELLE_LIGNE_TOTAL = "total";
const PREFIXE_FILLE = /^-\s/;
const FINESS_EN_FIN = /\((\d{9})\)$/;

const ANNEES = ["2023", "2024"] as const;

const COLONNES_ART80_TOTAL: Record<string, string> = {
  "2023": "B",
  "2024": "C",
};

const COLONNES_HORS_ART80: {
  vehicule: VehiculeCanonique;
  colonnes: Record<string, string>;
}[] = [
  { vehicule: "Assis", colonnes: { "2023": "P", "2024": "Q" } },
  { vehicule: "Assis", colonnes: { "2023": "R", "2024": "S" } },
  { vehicule: "Ambulance", colonnes: { "2023": "T", "2024": "U" } },
  { vehicule: "Autre", colonnes: { "2023": "V", "2024": "W" } },
];

interface Fille {
  r: number;
  finess: string;
}

interface Groupe {
  r: number;
  libelle: string;
  filles: Fille[];
}

interface Cle {
  finess_juridique: string;
  ght_libelle: string;
}

type XlsxSheet = ReturnType<typeof Xlsx.sheet>;
