import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

export const racine = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export type Fonction = { ligne: number; lignes: number };

export function sources(...dossiers: string[]): string[] {
  const trouves: string[] = [];
  const parcourir = (dossier: string) => {
    for (const entree of readdirSync(join(racine, dossier), {
      withFileTypes: true,
    })) {
      const chemin = `${dossier}/${entree.name}`;
      if (entree.isDirectory()) parcourir(chemin);
      else if (/\.tsx?$/.test(entree.name)) trouves.push(chemin);
    }
  };
  for (const chemin of dossiers) {
    if (statSync(join(racine, chemin)).isDirectory()) parcourir(chemin);
    else if (/\.tsx?$/.test(chemin)) trouves.push(chemin);
  }
  return trouves;
}

export function texteDe(fichier: string): string {
  return readFileSync(join(racine, fichier), "utf-8");
}

export function lignesDe(fichier: string): number {
  return texteDe(fichier).split("\n").length;
}

export function astDe(fichier: string): ts.SourceFile {
  return ts.createSourceFile(
    fichier,
    texteDe(fichier),
    ts.ScriptTarget.Latest,
    true,
  );
}

export function specificateursDe(fichier: string): string[] {
  return [...texteDe(fichier).matchAll(IMPORT)]
    .map((correspondance) => correspondance[1])
    .filter((specificateur) => specificateur?.startsWith("."))
    .map((specificateur) => specificateur as string);
}

export function importsDe(fichier: string): string[] {
  return specificateursDe(fichier).map((specificateur) =>
    relative(racine, resolve(dirname(join(racine, fichier)), specificateur)),
  );
}

export function resoudre(
  fichier: string,
  specificateur: string,
): string | null {
  const base = relative(
    racine,
    resolve(dirname(join(racine, fichier)), specificateur),
  );
  const candidats = [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`];
  return (
    candidats.find((c) => /\.tsx?$/.test(c) && existsSync(join(racine, c))) ??
    null
  );
}

export function franchissements(
  depuis: string[],
  vers: (cible: string) => boolean,
): string[] {
  return sources(...depuis).flatMap((fichier) =>
    importsDe(fichier)
      .filter(vers)
      .map((cible) => `${fichier} → ${cible}`),
  );
}

export function fonctionsDe(fichier: string): Fonction[] {
  const source = astDe(fichier);
  const trouvees: Fonction[] = [];
  const visiter = (noeud: ts.Node) => {
    const corps = estUneFonction(noeud) ? noeud.body : undefined;
    if (corps && ts.isBlock(corps)) {
      const debut = source.getLineAndCharacterOfPosition(corps.getStart()).line;
      const fin = source.getLineAndCharacterOfPosition(corps.getEnd()).line;
      trouvees.push({ ligne: debut + 1, lignes: fin - debut - 1 });
    }
    ts.forEachChild(noeud, visiter);
  };
  visiter(source);
  return trouvees;
}

const IMPORT = /(?:from|import)\s*\(?\s*["']([^"']+)["']/g;

type NoeudFonction =
  | ts.FunctionDeclaration
  | ts.FunctionExpression
  | ts.ArrowFunction
  | ts.MethodDeclaration;

function estUneFonction(noeud: ts.Node): noeud is NoeudFonction {
  return (
    ts.isFunctionDeclaration(noeud) ||
    ts.isFunctionExpression(noeud) ||
    ts.isArrowFunction(noeud) ||
    ts.isMethodDeclaration(noeud)
  );
}

const PAQUET = /(?:from|import)\s*\(?\s*["']([^."'][^"']*)["']/g;
export const paquetsDe = (fichier: string) =>
  [...texteDe(fichier).matchAll(PAQUET)].flatMap(([, paquet]) =>
    paquet ? [paquet] : [],
  );
