import { join } from "node:path";
import type { TrajetReconcilieRow } from "../contrats.ts";
import { Csv } from "../csv.ts";
import { Paths } from "../paths.ts";
import { TOUS_TRANSPORTS } from "./vehicules.ts";

export interface MartPlateformeConfig {
  fichier: string;
  log: string;
  grain: (t: TrajetReconcilieRow) => string;
  identite: (cle: string) => Row;
  annee?: string;
}

export class MartPlateforme {
  readonly #config: MartPlateformeConfig;

  constructor(config: MartPlateformeConfig) {
    this.#config = config;
  }

  execute(trajets: TrajetReconcilieRow[]): void {
    const rows = this.calculer(trajets);
    Csv.write(join(Paths.MARTS, this.#config.fichier), rows);
    this.#report(rows);
  }

  calculer(trajets: TrajetReconcilieRow[]): Row[] {
    const cellules = new Map<string, Cellule>();
    for (const t of trajets) this.#accumuler(cellules, t);
    return [...cellules.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .flatMap(([cle, cellule]) => this.#lignes(cle, cellule));
  }

  #accumuler(cellules: Map<string, Cellule>, t: TrajetReconcilieRow): void {
    if (t.enveloppe !== "Hors Article 80") return;
    const { annee } = this.#config;
    if (annee && t.annee !== annee) return;
    const grain = this.#config.grain(t);
    if (!grain) return;
    const vehicules = annee
      ? [t.vehicule_canonique, TOUS_TRANSPORTS]
      : [t.vehicule_canonique];
    for (const vehicule of vehicules)
      this.#ajouter(cellules, `${grain}|${t.annee}|${vehicule}`, t);
  }

  #ajouter(
    cellules: Map<string, Cellule>,
    cle: string,
    t: TrajetReconcilieRow,
  ): void {
    const cellule = this.#cellule(cellules, cle);
    const nb = Number(t.nb_trajets);
    if (t.role === "referentiel-national") cellule.nb_reference += nb;
    else if (t.role === "plateforme") {
      const nom = t.plateforme || t.source;
      cellule.parPlateforme.set(
        nom,
        (cellule.parPlateforme.get(nom) ?? 0) + nb,
      );
    }
  }

  #cellule(cellules: Map<string, Cellule>, cle: string): Cellule {
    const connue = cellules.get(cle);
    if (connue) return connue;
    const cellule: Cellule = { nb_reference: 0, parPlateforme: new Map() };
    cellules.set(cle, cellule);
    return cellule;
  }

  #lignes(cle: string, cellule: Cellule): Row[] {
    const [grain, annee, vehicule] = cle.split("|") as [string, string, string];
    return [...cellule.parPlateforme.entries()]
      .filter(([, nb]) => nb > 0)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([plateforme, nb]) => ({
        ...this.#config.identite(grain),
        annee,
        vehicule,
        plateforme,
        ...this.#mesures(nb, cellule.nb_reference),
      }));
  }

  #mesures(nb: number, reference: number): Row {
    const part = reference > 0 ? Number((nb / reference).toFixed(4)) : "";
    const depasse = typeof part === "number" && part > 1;
    if (this.#config.annee)
      return {
        nb_plateforme: nb,
        nb_cnam: reference,
        ratio: part,
        alerte_qualite: depasse ? "ratio>1" : "",
      };
    return {
      nb_plateforme: nb,
      nb_reference: reference,
      part,
      alerte_qualite: depasse ? "part>1" : "",
    };
  }

  #report(rows: Row[]): void {
    const plateformes = new Set(rows.map((r) => r.plateforme)).size;
    console.log(
      `marts ${this.#config.log.padEnd(15)}: ${rows.length} lignes (une par plateforme, ${plateformes} plateformes)`,
    );
  }
}

type Row = Record<string, string | number>;

interface Cellule {
  nb_reference: number;
  parPlateforme: Map<string, number>;
}
