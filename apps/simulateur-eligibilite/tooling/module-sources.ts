import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

export function contient(dossier: string, chemin: string): boolean {
  return chemin === dossier || chemin.startsWith(`${dossier}/`);
}

export class Sources {
  private readonly racine: string;

  constructor(racine: string) {
    this.racine = racine;
  }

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

  fichiersDe(dossier: string): string[] {
    return readdirSync(join(this.racine, dossier), {
      withFileTypes: true,
    }).flatMap((entree) => {
      const chemin = `${dossier}/${entree.name}`;
      if (entree.isDirectory()) return this.fichiersDe(chemin);
      return /\.tsx?$/.test(entree.name) ? [chemin] : [];
    });
  }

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

  importent(fichiers: string[], dossier: string): boolean {
    return fichiers.some((fichier) =>
      this.importsDe(fichier).some((cible) => contient(dossier, cible)),
    );
  }

  paquetsDe(fichiers: string[]): string[] {
    const paquets = fichiers
      .flatMap((fichier) => this.specificateursDe(fichier))
      .filter((specificateur) => !specificateur.startsWith("."))
      .map(nomDuPaquet);
    return [...new Set(paquets)].sort();
  }

  classesDe(fichier: string): string[] {
    return [...this.texteDe(fichier).matchAll(CLASSE)].flatMap(([, nom]) =>
      nom ? [nom] : [],
    );
  }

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

function nomDuPaquet(specificateur: string): string {
  const [premier, second] = specificateur.split("/");
  return specificateur.startsWith("@") ? `${premier}/${second}` : `${premier}`;
}
