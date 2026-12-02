// Fait l'inventaire des modules de l'app d'après la classe `Module` que chaque
// `index.ts` déclare (ADR-0043) : le README de chacun, et où sa déclaration
// s'écarte du code. N'écrit rien : `generer-modules-docs.ts` écrit, un test
// compare.

import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import type { Module } from "../shared/module.vo.ts";
import {
  type Composant,
  type Declare,
  type Dependance,
  readmeDe,
} from "./module-readme.ts";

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
  private readonly racine: string;
  private readonly charger: Charger;

  constructor(racine: string, charger: Charger) {
    this.racine = racine;
    this.charger = charger;
  }

  /** Chaque module déclaré, avec son README et ses écarts. */
  async inventaire(): Promise<Inventaire> {
    const dossiers = RACINES.flatMap((racine) =>
      this.dossiersAvecIndex(racine),
    );
    const declares = await this.declares(dossiers);
    const connus = [...declares.values()];
    return {
      modules: connus.map((declare) =>
        this.documente(declare, dossiers, declares),
      ),
      sansModule: dossiers.filter(
        (dossier) => !connus.some((declare) => declare.dossier === dossier),
      ),
    };
  }

  // ---- implémentation ----

  private dossiersAvecIndex(dossier: string): string[] {
    const entrees = readdirSync(join(this.racine, dossier), {
      withFileTypes: true,
    });
    const ici = entrees.some((entree) => entree.name === "index.ts")
      ? [dossier]
      : [];
    const dessous = entrees
      .filter((entree) => entree.isDirectory())
      .flatMap((entree) => this.dossiersAvecIndex(`${dossier}/${entree.name}`));
    return [...ici, ...dessous];
  }

  /**
   * Les modules déclarés, par leur classe : c'est par elle qu'un parent nomme
   * un sous-module. La classe de base se charge par la même porte que les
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

  private documente(
    declare: Declare,
    dossiers: string[],
    declares: Map<Classe, Declare>,
  ): ModuleDocumente {
    const sousModules = sousModulesDe(declare.dossier, dossiers);
    const fichiers = this.fichiersDe(declare.dossier).filter(
      (fichier) => !sousModules.some((sous) => fichier.startsWith(`${sous}/`)),
    );
    const composants: Composant[] = declare.module.components.map(
      (composant) =>
        "module" in composant
          ? {
              role: composant.role,
              sousModule: declares.get(composant.module) ?? null,
              nom: composant.module.name,
            }
          : { role: composant.role, paquet: composant.package },
    );
    return {
      dossier: declare.dossier,
      readme: readmeDe(declare, composants, this.dependances(sousModules)),
      ecarts: [
        ...ecartsDesSousModules(composants, sousModules),
        ...ecartsDesPaquets(composants, this.paquetsDe(fichiers)),
      ],
    };
  }

  /** Qui s'appuie sur qui parmi les sous-modules, lu dans leurs imports. */
  private dependances(sousModules: string[]): Dependance[] {
    return sousModules.flatMap((de) =>
      sousModules
        .filter(
          (vers) => vers !== de && this.importent(this.fichiersDe(de), vers),
        )
        .map((vers) => ({ de, vers })),
    );
  }

  private importent(fichiers: string[], dossier: string): boolean {
    return fichiers.some((fichier) =>
      this.importsDe(fichier).some(
        (cible) => cible === dossier || cible.startsWith(`${dossier}/`),
      ),
    );
  }

  private fichiersDe(dossier: string): string[] {
    return readdirSync(join(this.racine, dossier), {
      withFileTypes: true,
    }).flatMap((entree) => {
      const chemin = `${dossier}/${entree.name}`;
      if (entree.isDirectory()) return this.fichiersDe(chemin);
      return /\.tsx?$/.test(entree.name) ? [chemin] : [];
    });
  }

  private specificateursDe(fichier: string): string[] {
    const texte = readFileSync(join(this.racine, fichier), "utf-8");
    return [...texte.matchAll(IMPORT)].flatMap(([, specificateur]) =>
      specificateur ? [specificateur] : [],
    );
  }

  private importsDe(fichier: string): string[] {
    return this.specificateursDe(fichier)
      .filter((specificateur) => specificateur.startsWith("."))
      .map((specificateur) =>
        relative(
          this.racine,
          resolve(dirname(join(this.racine, fichier)), specificateur),
        ),
      );
  }

  private paquetsDe(fichiers: string[]): string[] {
    const paquets = fichiers
      .flatMap((fichier) => this.specificateursDe(fichier))
      .filter((specificateur) => !specificateur.startsWith("."))
      .map(nomDuPaquet);
    return [...new Set(paquets)].sort();
  }
}

// Les racines où vivent des modules. `server/` n'a pas d'`index.ts`.
const RACINES = ["core", "front"];
const BASE = "shared/module.vo.ts";
const IMPORT = /(?:from|import)\s*\(?\s*["']([^"']+)["']/g;

type Classe = new () => Module;

/** Les modules directement sous ce dossier : aucun autre module entre eux. */
function sousModulesDe(dossier: string, dossiers: string[]): string[] {
  const dessous = dossiers.filter((autre) => autre.startsWith(`${dossier}/`));
  return dessous.filter(
    (sous) => !dessous.some((entre) => sous.startsWith(`${entre}/`)),
  );
}

/** `@scope/nom/sous-chemin` et `nom/sous-chemin` désignent le paquet seul. */
function nomDuPaquet(specificateur: string): string {
  const [premier, second] = specificateur.split("/");
  return specificateur.startsWith("@") ? `${premier}/${second}` : `${premier}`;
}

function ecartsDesSousModules(
  composants: Composant[],
  sousModules: string[],
): string[] {
  const declares = composants.flatMap((composant) =>
    "nom" in composant ? [composant] : [],
  );
  const dossiers = declares.flatMap(({ sousModule }) =>
    sousModule ? [sousModule.dossier] : [],
  );
  const enTrop = declares.filter(
    ({ sousModule }) =>
      !sousModule || !sousModules.includes(sousModule.dossier),
  );
  return [
    ...enTrop.map(
      ({ nom }) => `\`${nom}\` est déclaré sans être un sous-module`,
    ),
    ...sousModules
      .filter((sous) => !dossiers.includes(sous))
      .map((sous) => `le sous-module \`${sous}\` n'est pas déclaré`),
  ];
}

function ecartsDesPaquets(
  composants: Composant[],
  importes: string[],
): string[] {
  const declares = composants.flatMap((composant) =>
    "paquet" in composant ? [composant.paquet] : [],
  );
  return [
    ...declares
      .filter((paquet) => !importes.includes(paquet))
      .map((paquet) => `le paquet \`${paquet}\` est déclaré sans être importé`),
    ...importes
      .filter((paquet) => !declares.includes(paquet))
      .map((paquet) => `le paquet \`${paquet}\` est importé sans être déclaré`),
  ];
}
