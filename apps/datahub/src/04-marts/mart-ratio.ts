import { join } from "node:path";
import type { CelluleRatio, TrajetReconcilieRow } from "../contrats.ts";
import { Csv } from "../csv.ts";
import { Paths } from "../paths.ts";
import type { VehiculeCanonique } from "../types.ts";
import { joindrePlateformes } from "./plateformes.ts";

export interface MartRatioConfig {
  fichier: string;
  log: string;
  grain: (t: TrajetReconcilieRow) => string;
  identite: (cle: string) => Row;
  seulementCouvertes?: boolean;
}

interface Accu {
  nb_plateforme: number;
  nb_reference: number;
  plateformes: Set<string>;
}

export class MartRatio {
  readonly #config: MartRatioConfig;

  constructor(config: MartRatioConfig) {
    this.#config = config;
  }

  execute(trajets: TrajetReconcilieRow[]): void {
    const rows = this.calculer(trajets);
    Csv.write(join(Paths.MARTS, this.#config.fichier), rows);
    this.#report(rows);
  }

  calculer(trajets: TrajetReconcilieRow[]): Row[] {
    return this.#construire(this.#agreger(trajets));
  }

  #agreger(trajets: TrajetReconcilieRow[]): Map<string, Accu> {
    const cellules = new Map<string, Accu>();
    for (const t of trajets) this.#accumuler(cellules, t);
    return cellules;
  }

  #accumuler(cellules: Map<string, Accu>, t: TrajetReconcilieRow): void {
    if (t.enveloppe !== "Hors Article 80") return;
    const grain = this.#config.grain(t);
    if (!grain) return;
    const accu = this.#accu(
      cellules,
      `${grain}|${t.annee}|${t.vehicule_canonique}`,
    );
    if (t.role === "referentiel-national")
      accu.nb_reference += Number(t.nb_trajets);
    else if (t.role === "plateforme") {
      accu.nb_plateforme += Number(t.nb_trajets);
      if (t.plateforme) accu.plateformes.add(t.plateforme);
    }
  }

  #accu(cellules: Map<string, Accu>, cle: string): Accu {
    const connu = cellules.get(cle);
    if (connu) return connu;
    const accu: Accu = {
      nb_plateforme: 0,
      nb_reference: 0,
      plateformes: new Set(),
    };
    cellules.set(cle, accu);
    return accu;
  }

  #construire(cellules: Map<string, Accu>): Row[] {
    const couvertes = new Set(
      [...cellules.entries()]
        .filter(([, accu]) => accu.nb_plateforme > 0)
        .map(([cle]) => grainDe(cle)),
    );
    return [...cellules.entries()]
      .filter(
        ([cle]) =>
          !this.#config.seulementCouvertes || couvertes.has(grainDe(cle)),
      )
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([cle, accu]) => this.#toRow(cle, accu));
  }

  #toRow(cle: string, accu: Accu): Row {
    const [grain, annee, vehicule] = cle.split("|") as [
      string,
      string,
      VehiculeCanonique,
    ];
    return {
      ...this.#config.identite(grain),
      ...this.#cellule(annee, vehicule, accu),
    };
  }

  #cellule(
    annee: string,
    vehicule: VehiculeCanonique,
    accu: Accu,
  ): CelluleRatio {
    const part =
      accu.nb_reference > 0
        ? Number((accu.nb_plateforme / accu.nb_reference).toFixed(4))
        : "";
    return {
      annee,
      vehicule,
      plateforme: joindrePlateformes(accu.plateformes),
      nb_plateforme: accu.nb_plateforme,
      nb_reference: accu.nb_reference,
      part,
      alerte_qualite: typeof part === "number" && part > 1 ? "part>1" : "",
    };
  }

  #report(rows: Row[]): void {
    const sansDenominateur = rows.filter((r) => r.part === "").length;
    const anomalies = rows.filter((r) => r.alerte_qualite === "part>1").length;
    console.log(
      `marts ${this.#config.log.padEnd(15)}: ${rows.length} lignes (${sansDenominateur} sans dénominateur, ${anomalies} part>1)`,
    );
  }
}

type Row = Record<string, string | number>;

function grainDe(cle: string): string {
  return cle.split("|")[0] ?? "";
}
