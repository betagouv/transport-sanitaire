import type { Module } from "../shared/module.vo.ts";
import { contient, type Sources } from "./module-sources.ts";

export type Declare = { dossier: string; module: Module };

export type Classe = new () => Module;

export type Terrain = {
  dossiers: string[];
  declares: Map<Classe, Declare>;
  sources: Sources;
};

export function sousModulesDe(dossier: string, dossiers: string[]): string[] {
  const dessous = dossiers.filter(
    (autre) => autre !== dossier && contient(dossier, autre),
  );
  return dessous.filter(
    (sous) => !dessous.some((entre) => sous !== entre && contient(entre, sous)),
  );
}

export function ecartsDe(declare: Declare, terrain: Terrain): string[] {
  const sousModules = sousModulesDe(declare.dossier, terrain.dossiers);
  const propres = terrain.sources
    .fichiersDe(declare.dossier)
    .filter((fichier) => !sousModules.some((sous) => contient(sous, fichier)));
  return [
    ...ecartsDesSousModules(declare, sousModules, terrain),
    ...ecartsDesPaquets(declare, terrain.sources.paquetsDe(propres)),
    ...ecartsDesVoisins(declare, terrain),
    ...ecartsDesNotions(declare, sousModules, propres, terrain),
  ];
}

function ecartsDesSousModules(
  { module }: Declare,
  sousModules: string[],
  { declares }: Terrain,
): string[] {
  const classes = module.components.flatMap((composant) =>
    "module" in composant ? [composant.module] : [],
  );
  const dossiers = classes.map((classe) => declares.get(classe)?.dossier);
  return [
    ...classes
      .filter((_, rang) => !sousModules.includes(dossiers[rang] ?? ""))
      .map(({ name }) => `\`${name}\` est déclaré sans être un sous-module`),
    ...sousModules
      .filter((sous) => !dossiers.includes(sous))
      .map((sous) => `le sous-module \`${sous}\` n'est pas déclaré`),
  ];
}

function ecartsDesPaquets({ module }: Declare, importes: string[]): string[] {
  const declares = module.components.flatMap((composant) =>
    "package" in composant ? [composant.package] : [],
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

function ecartsDesVoisins(declare: Declare, terrain: Terrain): string[] {
  const importes = voisinsImportes(declare, terrain);
  const declaresIci = declare.module.uses
    .filter((use) => !use.from)
    .map((use) => ({
      nom: use.module.name,
      dossier: terrain.declares.get(use.module)?.dossier ?? null,
    }));
  return [
    ...declaresIci
      .filter(({ dossier }) => !dossier || !importes.includes(dossier))
      .map(
        ({ nom }) => `\`uses\` nomme \`${nom}\`, qu'aucun fichier n'importe`,
      ),
    ...importes
      .filter(
        (voisin) => !declaresIci.some(({ dossier }) => dossier === voisin),
      )
      .map((voisin) => `\`${voisin}\` est importé sans être dans \`uses\``),
  ];
}

function voisinsImportes(
  declare: Declare,
  { declares, sources }: Terrain,
): string[] {
  const voisins = [...declares.values()]
    .map(({ dossier }) => dossier)
    .filter(
      (dossier) =>
        !contient(dossier, declare.dossier) &&
        !contient(declare.dossier, dossier),
    );
  const fichiers = sources
    .fichiersDe(declare.dossier)
    .filter((fichier) => fichier !== `${declare.dossier}/index.ts`);
  return voisins
    .filter(
      (dossier) =>
        !voisins.some((autre) => autre !== dossier && contient(autre, dossier)),
    )
    .filter((voisin) => sources.importent(fichiers, voisin));
}

type Notion = { notion: string; sous: string | null };

function ecartsDesNotions(
  declare: Declare,
  sousModules: string[],
  propres: string[],
  terrain: Terrain,
): string[] {
  const attendus = notionsAttendues(declare, sousModules, propres, terrain);
  const declaresIci = declare.module.uses.flatMap((use): Notion[] =>
    use.from
      ? [
          {
            notion: use.from.name,
            sous: terrain.declares.get(use.module)?.dossier ?? null,
          },
        ]
      : [],
  );
  return [
    ...declaresIci
      .filter((declaree) => !attendus.some((a) => pareil(a, declaree)))
      .map(
        ({ notion, sous }) =>
          `\`uses\` dit que \`${notion}\` dépend de \`${sous}\`, ce que le code ne fait pas`,
      ),
    ...attendus
      .filter((attendu) => !declaresIci.some((d) => pareil(attendu, d)))
      .map(
        ({ notion, sous }) =>
          `\`${notion}\` importe \`${sous}\` sans que \`uses\` le dise (\`from: ${notion}\`)`,
      ),
  ];
}

function notionsAttendues(
  declare: Declare,
  sousModules: string[],
  propres: string[],
  { sources }: Terrain,
): Notion[] {
  return propres
    .filter((fichier) => fichier !== `${declare.dossier}/index.ts`)
    .flatMap((fichier) =>
      sources
        .classesDe(fichier)
        .flatMap((notion) =>
          sousModules
            .filter((sous) => sources.importent([fichier], sous))
            .map((sous) => ({ notion, sous })),
        ),
    );
}

function pareil(a: Notion, b: Notion): boolean {
  return a.notion === b.notion && a.sous === b.sous;
}
