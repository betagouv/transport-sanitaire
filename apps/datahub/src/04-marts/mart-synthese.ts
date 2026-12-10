import { join } from "node:path";
import { Csv } from "../csv.ts";
import { Paths } from "../paths.ts";
import { TOUS_TRANSPORTS } from "./vehicules.ts";

export class MartSynthese {
  readonly #annees: string[];

  constructor(annees: string[]) {
    this.#annees = annees;
  }

  execute(): void {
    const rows = this.#annees.flatMap((annee) =>
      GRAINS.flatMap((grain) =>
        this.calculer(
          annee,
          grain,
          Csv.read(join(Paths.MARTS, `mart_${grain}_${annee}.csv`)),
        ),
      ),
    );
    Csv.write(join(Paths.MARTS, "mart_synthese.csv"), rows);
    console.log(
      `marts synthese       : ${rows.length} lignes (par année, grain et classe de taille)`,
    );
  }

  calculer(annee: string, grain: string, rollup: Ligne[]): Row[] {
    const groupes = new Map(
      [
        ...TAILLES.map((t) => t.libelle),
        SANS_REMBOURSEMENT,
        TOUTES_TAILLES,
      ].map((taille) => [taille, groupeVide()]),
    );
    for (const r of rollup) {
      if (r.vehicule !== TOUS_TRANSPORTS) continue;
      const nbCnam = Number(r.nb_cnam) || 0;
      const nbPlateforme = Number(r.nb_plateforme) || 0;
      for (const taille of [classe(nbCnam), TOUTES_TAILLES])
        compter(groupes.get(taille) ?? groupeVide(), nbCnam, nbPlateforme);
    }
    return [...groupes.entries()].map(([taille, g]) =>
      toRow(annee, grain, taille, g),
    );
  }
}

type Row = Record<string, string | number>;

type Ligne = Record<string, string>;

const GRAINS = ["juridique", "ght"];

const TAILLES = [
  { plancher: 50_000, libelle: "4. 50 000 trajets et plus" },
  { plancher: 10_000, libelle: "3. 10 000 à 49 999 trajets" },
  { plancher: 1_000, libelle: "2. 1 000 à 9 999 trajets" },
  { plancher: 1, libelle: "1. Moins de 1 000 trajets" },
].reverse();
const SANS_REMBOURSEMENT = "0. Sans remboursement";
const TOUTES_TAILLES = "Toutes tailles";

function classe(nbCnam: number): string {
  const taille = TAILLES.findLast((t) => nbCnam >= t.plancher);
  return taille?.libelle ?? SANS_REMBOURSEMENT;
}

interface Groupe {
  nb_entites: number;
  nb_avec_remboursement: number;
  nb_avec_plateforme: number;
  nb_cnam: number;
  nb_cnam_couvert: number;
  nb_plateforme: number;
}

function groupeVide(): Groupe {
  return {
    nb_entites: 0,
    nb_avec_remboursement: 0,
    nb_avec_plateforme: 0,
    nb_cnam: 0,
    nb_cnam_couvert: 0,
    nb_plateforme: 0,
  };
}

function compter(g: Groupe, nbCnam: number, nbPlateforme: number): void {
  g.nb_entites += 1;
  if (nbCnam > 0) g.nb_avec_remboursement += 1;
  if (nbPlateforme > 0) g.nb_avec_plateforme += 1;
  g.nb_cnam += nbCnam;
  if (nbPlateforme > 0) g.nb_cnam_couvert += nbCnam;
  g.nb_plateforme += nbPlateforme;
}

function toRow(annee: string, grain: string, taille: string, g: Groupe): Row {
  return {
    annee,
    grain,
    taille,
    nb_entites: g.nb_entites,
    nb_avec_remboursement: g.nb_avec_remboursement,
    nb_avec_plateforme: g.nb_avec_plateforme,
    part_entites_couvertes: part(g.nb_avec_plateforme, g.nb_entites),
    nb_cnam: g.nb_cnam,
    nb_cnam_couvert: g.nb_cnam_couvert,
    part_cnam_couvert: part(g.nb_cnam_couvert, g.nb_cnam),
    nb_plateforme: g.nb_plateforme,
    ratio: part(g.nb_plateforme, g.nb_cnam),
    ratio_couvert: part(g.nb_plateforme, g.nb_cnam_couvert),
  };
}

function part(numerateur: number, denominateur: number): number | "" {
  return denominateur > 0 ? Number((numerateur / denominateur).toFixed(4)) : "";
}
