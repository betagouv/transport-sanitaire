// Lit les sources de l'app comme des données, pour la documentation des
// modules (ADR-0043) : les dossiers qui ont un `index.ts`, leurs fichiers, ce
// que chaque fichier importe et les classes qu'il déclare.

import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

/** Ce chemin est-il ce dossier, ou dedans ? */
export function contient(dossier: string, chemin: string): boolean {
  return chemin === dossier || chemin.startsWith(`${dossier}/`);
}

/** Les sources de l'app. Tout chemin part de sa racine. */
export class Sources {
  private readonly racine: string;

  constructor(racine: string) {
    this.racine = racine;
  }

  /** Les dossiers qui ont un `index.ts`, sous celui-ci et lui compris. */
  dossiersAvecIndex(dossier: string): string[] {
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

  /** Les fichiers TypeScript d'un dossier, sous-dossiers compris. */
  fichiersDe(dossier: string): string[] {
    return readdirSync(join(this.racine, dossier), {
      withFileTypes: true,
    }).flatMap((entree) => {
      const chemin = `${dossier}/${entree.name}`;
      if (entree.isDirectory()) return this.fichiersDe(chemin);
      return /\.tsx?$/.test(entree.name) ? [chemin] : [];
    });
  }

  /** Les chemins que ce fichier importe. Les paquets npm sont ignorés. */
  importsDe(fichier: string): string[] {
    return this.specificateursDe(fichier)
      .filter((specificateur) => specificateur.startsWith("."))
      .map((specificateur) =>
        relative(
          this.racine,
          resolve(dirname(join(this.racine, fichier)), specificateur),
        ),
      );
  }

  /** Ces fichiers importent-ils quelque chose de ce dossier ? */
  importent(fichiers: string[], dossier: string): boolean {
    return fichiers.some((fichier) =>
      this.importsDe(fichier).some((cible) => contient(dossier, cible)),
    );
  }

  /** Les paquets npm que ces fichiers importent, sans doublon. */
  paquetsDe(fichiers: string[]): string[] {
    const paquets = fichiers
      .flatMap((fichier) => this.specificateursDe(fichier))
      .filter((specificateur) => !specificateur.startsWith("."))
      .map(nomDuPaquet);
    return [...new Set(paquets)].sort();
  }

  /** Les noms des classes que ce fichier exporte. */
  classesDe(fichier: string): string[] {
    return [...this.texteDe(fichier).matchAll(CLASSE)].flatMap(([, nom]) =>
      nom ? [nom] : [],
    );
  }

  // ---- implémentation ----

  private texteDe(fichier: string): string {
    return readFileSync(join(this.racine, fichier), "utf-8");
  }

  private specificateursDe(fichier: string): string[] {
    return [...this.texteDe(fichier).matchAll(IMPORT)].flatMap(
      ([, specificateur]) => (specificateur ? [specificateur] : []),
    );
  }
}

const IMPORT = /(?:from|import)\s*\(?\s*["']([^"']+)["']/g;
const CLASSE = /^export (?:abstract )?class (\w+)/gm;

/** `@scope/nom/sous-chemin` et `nom/sous-chemin` désignent le paquet seul. */
function nomDuPaquet(specificateur: string): string {
  const [premier, second] = specificateur.split("/");
  return specificateur.startsWith("@") ? `${premier}/${second}` : `${premier}`;
}
