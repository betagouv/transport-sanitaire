import type { Module } from "../shared/module.vo.ts";
import {
  type Classe,
  type Declare,
  ecartsDe,
  type Terrain,
} from "./module-ecarts.ts";
import { type Portrait, readmeDe } from "./module-readme.ts";
import { Sources } from "./module-sources.ts";

export type Charger = (fichier: string) => Promise<Record<string, unknown>>;

export type ModuleDocumente = {
  dossier: string;
  readme: string;
  ecarts: string[];
};

export type Inventaire = {
  modules: ModuleDocumente[];
  sansModule: string[];
};

export class ModulesDocs {
  private readonly sources: Sources;
  private readonly charger: Charger;

  constructor(racine: string, charger: Charger) {
    this.sources = new Sources(racine);
    this.charger = charger;
  }

  async inventaire(): Promise<Inventaire> {
    const dossiers = RACINES.flatMap((racine) =>
      this.sources.dossiersAvecIndex(racine),
    );
    const declares = await this.declares(dossiers);
    const terrain: Terrain = { dossiers, declares, sources: this.sources };
    const connus = [...declares.values()];
    return {
      modules: connus.map((declare) => ({
        dossier: declare.dossier,
        readme: readmeDe(portraitDe(declare, declares)),
        ecarts: ecartsDe(declare, terrain),
      })),
      sansModule: dossiers.filter(
        (dossier) => !connus.some((declare) => declare.dossier === dossier),
      ),
    };
  }

  private async declares(dossiers: string[]): Promise<Map<Classe, Declare>> {
    const { Module: base } = (await this.charger(BASE)) as { Module: Classe };
    const declares = new Map<Classe, Declare>();
    for (const dossier of dossiers) {
      const exports = await this.charger(`${dossier}/index.ts`);
      const classe = Object.values(exports).find(
        (valeur): valeur is Classe =>
          typeof valeur === "function" && valeur.prototype instanceof base,
      );
      if (classe) declares.set(classe, { dossier, module: new classe() });
    }
    return declares;
  }
}

const RACINES = ["core", "front"];
const BASE = "shared/module.vo.ts";

function portraitDe(
  declare: Declare,
  declares: Map<Classe, Declare>,
): Portrait {
  const { components } = declare.module;
  const sousModules = components.flatMap((composant) => {
    const sous = "module" in composant ? declares.get(composant.module) : null;
    return sous ? [{ declare: sous, role: composant.role }] : [];
  });
  return {
    module: declare,
    sousModules,
    paquets: components.flatMap((composant) =>
      "package" in composant
        ? [{ paquet: composant.package, role: composant.role }]
        : [],
    ),
    notions: dependancesDe(declare.module, declares).flatMap(
      ({ notion, vers, to }) => (notion ? [{ notion, vers, to }] : []),
    ),
    voisins: dependancesDe(declare.module, declares).filter(
      ({ notion }) => !notion,
    ),
    entreEux: sousModules.flatMap(({ declare: de }) =>
      dependancesDe(de.module, declares)
        .filter(
          ({ notion, vers }) =>
            !notion && sousModules.some((sous) => sous.declare === vers),
        )
        .map(({ vers, to }) => ({ de, vers, to })),
    ),
  };
}

function dependancesDe(
  module: Module,
  declares: Map<Classe, Declare>,
): { notion: string | null; vers: Declare; to: string }[] {
  return module.uses.flatMap((use) => {
    const vers = declares.get(use.module);
    return vers ? [{ notion: use.from?.name ?? null, vers, to: use.to }] : [];
  });
}
