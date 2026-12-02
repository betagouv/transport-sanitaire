// Fait l'inventaire des modules de l'app d'après la classe `Module` que chaque
// `index.ts` déclare (ADR-0043) : le README de chacun, et où sa déclaration
// s'écarte du code. N'écrit rien : `generer-modules-docs.ts` écrit, un test
// compare.

import type { Module } from "../shared/module.vo.ts";
import {
  type Classe,
  type Declare,
  ecartsDe,
  type Terrain,
} from "./module-ecarts.ts";
import { type Portrait, readmeDe } from "./module-readme.ts";
import { Sources } from "./module-sources.ts";

/** Charge un fichier de l'app, donné depuis sa racine, et donne ses exports. */
export type Charger = (fichier: string) => Promise<Record<string, unknown>>;

export type ModuleDocumente = {
  /** Le dossier du module, depuis la racine de l'app. */
  dossier: string;
  /** Son `README.md`, tel qu'il doit être sur le disque. */
  readme: string;
  /** Ce que sa déclaration dit et que le code contredit. */
  ecarts: string[];
};

export type Inventaire = {
  modules: ModuleDocumente[];
  /** Les dossiers dont l'`index.ts` ne déclare aucun module. */
  sansModule: string[];
};

/** Les modules de l'app, lus dans leurs `index.ts`. */
export class ModulesDocs {
  private readonly sources: Sources;
  private readonly charger: Charger;

  constructor(racine: string, charger: Charger) {
    this.sources = new Sources(racine);
    this.charger = charger;
  }

  /** Chaque module déclaré, avec son README et ses écarts. */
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

  // ---- implémentation ----

  /**
   * Les modules déclarés, par leur classe : c'est par elle qu'un module en
   * nomme un autre. La classe de base se charge par la même porte que les
   * index, sans quoi `instanceof` comparerait deux copies du même fichier.
   */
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

// Les racines où vivent des modules. `server/` n'a pas d'`index.ts`.
const RACINES = ["core", "front"];
const BASE = "shared/module.vo.ts";

/**
 * Ce que le schéma d'un module montre. Une référence à une classe qui n'est
 * pas un module déclaré est laissée de côté : `ecartsDe` la signale.
 */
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
