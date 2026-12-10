import { join } from "node:path";
import { Csv } from "../csv.ts";
import { Paths } from "../paths.ts";
import { joindrePlateformes, separerPlateformes } from "./plateformes.ts";
import { TOUS_TRANSPORTS, VEHICULES } from "./vehicules.ts";

export const ANNEES_ROLLUP = ["2024", "2025"];

export interface MartRollupAnnuelConfig {
  annee: string;
  source: string;
  fichier: string;
  log: string;
  cle: (r: Ligne) => string;
  identite: (r: Ligne) => Row;
  univers: () => Map<string, Row>;
}

export class MartRollupAnnuel {
  readonly #config: MartRollupAnnuelConfig;

  constructor(config: MartRollupAnnuelConfig) {
    this.#config = config;
  }

  execute(): void {
    const rows = this.calculer(
      Csv.read(join(Paths.MARTS, this.#config.source)),
      this.#config.univers(),
    );
    Csv.write(join(Paths.MARTS, this.#config.fichier), rows);
    this.#report(rows);
  }

  calculer(martRatio: Ligne[], univers = new Map<string, Row>()): Row[] {
    const parCle = new Map<string, Accu>();
    for (const [cle, identite] of univers) parCle.set(cle, accuVide(identite));
    for (const r of martRatio) this.#accumuler(parCle, r);
    return [...parCle.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .flatMap(([, accu]) => this.#toRows(accu));
  }

  #accumuler(parCle: Map<string, Accu>, r: Ligne): void {
    const cle = this.#config.cle(r);
    if (!cle) return;
    const accu = this.#accu(parCle, cle, r);
    if (r.annee !== this.#config.annee) return;
    for (const vehicule of [r.vehicule ?? "", TOUS_TRANSPORTS]) {
      const mesure = this.#mesure(accu, vehicule);
      mesure.nb_plateforme += Number(r.nb_plateforme) || 0;
      mesure.nb_cnam += Number(r.nb_reference) || 0;
      for (const nom of separerPlateformes(r.plateforme ?? ""))
        mesure.plateformes.add(nom);
    }
  }

  #accu(parCle: Map<string, Accu>, cle: string, r: Ligne): Accu {
    const connu = parCle.get(cle);
    if (connu) return connu;
    const accu = accuVide(this.#config.identite(r));
    parCle.set(cle, accu);
    return accu;
  }

  #mesure(accu: Accu, vehicule: string): Mesure {
    const connue = accu.parVehicule.get(vehicule);
    if (connue) return connue;
    const mesure = mesureVide();
    accu.parVehicule.set(vehicule, mesure);
    return mesure;
  }

  #toRows(accu: Accu): Row[] {
    return [...accu.parVehicule.entries()].map(([vehicule, mesure]) => {
      const ratio =
        mesure.nb_cnam > 0
          ? Number((mesure.nb_plateforme / mesure.nb_cnam).toFixed(4))
          : "";
      return {
        ...accu.identite,
        annee: this.#config.annee,
        vehicule,
        plateforme: joindrePlateformes(mesure.plateformes),
        nb_plateforme: mesure.nb_plateforme,
        nb_cnam: mesure.nb_cnam,
        ratio,
        alerte_qualite: typeof ratio === "number" && ratio > 1 ? "ratio>1" : "",
      };
    });
  }

  #report(rows: Row[]): void {
    const anomalies = rows.filter((r) => r.alerte_qualite === "ratio>1").length;
    const entites = rows.filter((r) => r.vehicule === TOUS_TRANSPORTS);
    const couvertes = entites.filter((r) => Number(r.nb_plateforme) > 0).length;
    console.log(
      `marts ${this.#config.log.padEnd(15)}: ${rows.length} lignes (année ${this.#config.annee}, ${entites.length} entités dont ${couvertes} avec trajets plateforme, ${anomalies} ratio>1)`,
    );
  }
}

type Row = Record<string, string | number>;

type Ligne = Record<string, string>;

interface Accu {
  identite: Row;
  parVehicule: Map<string, Mesure>;
}

interface Mesure {
  nb_plateforme: number;
  nb_cnam: number;
  plateformes: Set<string>;
}

function accuVide(identite: Row): Accu {
  const vehicules = [...VEHICULES, TOUS_TRANSPORTS];
  return {
    identite,
    parVehicule: new Map(vehicules.map((v) => [v, mesureVide()])),
  };
}

function mesureVide(): Mesure {
  return { nb_plateforme: 0, nb_cnam: 0, plateformes: new Set() };
}
