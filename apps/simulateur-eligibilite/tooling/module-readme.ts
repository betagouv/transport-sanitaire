// Écrit le texte du `README.md` d'un module d'après son portrait (ADR-0043) :
// son titre, sa description, un schéma où il contient ses composants et
// pointe vers ce dont il dépend, et la table de ses composants.

import { relative } from "node:path";
import type { Declare } from "./module-ecarts.ts";

/** Un module et tout ce que son schéma montre, références résolues. */
export type Portrait = {
  module: Declare;
  sousModules: { declare: Declare; role: string }[];
  paquets: { paquet: string; role: string }[];
  /** Une notion propre du module, qui dépend d'un de ses sous-modules. */
  notions: { notion: string; vers: Declare; to: string }[];
  /** Un module voisin dont le module dépend. */
  voisins: { vers: Declare; to: string }[];
  /** Un sous-module qui dépend d'un autre. */
  entreEux: { de: Declare; vers: Declare; to: string }[];
};

/** Le `README.md` d'un module, tel qu'il doit être sur le disque. */
export function readmeDe(portrait: Portrait): string {
  return [
    `<!-- Généré depuis \`index.ts\` par \`${COMMANDE}\` : ne pas modifier à la main. -->`,
    `# ${portrait.module.module.title}`,
    portrait.module.module.description,
    ...schema(portrait),
    ...tableDesComposants(portrait),
  ]
    .join("\n\n")
    .concat("\n");
}

// ---- implémentation ----

const COMMANDE = "pnpm --filter simulateur-eligibilite generer-modules-docs";

/**
 * Le module est la grande boîte : ses sous-modules et ses notions propres sont
 * dedans, les modules voisins et les paquets dont il dépend sont dehors. Un
 * module sans rien dedans est une boîte simple.
 */
function schema(portrait: Portrait): string[] {
  const { module } = portrait;
  const dedans = lignesDedans(portrait);
  const dehors = lignesDehors(portrait);
  if (dedans.length === 0 && dehors.length === 0) return [];
  const lui =
    dedans.length === 0
      ? [`  ${boite(module)}`]
      : [
          `  subgraph ${idDe(module)}["${module.module.title}"]`,
          ...dedans.map((ligne) => `    ${ligne}`),
          "  end",
        ];
  return [
    "## Schéma",
    LEGENDE,
    [
      "```mermaid",
      "graph TD",
      ...lui,
      ...dehors.map((ligne) => `  ${ligne}`),
      "```",
    ].join("\n"),
  ];
}

function lignesDedans({ sousModules, notions, entreEux }: Portrait): string[] {
  return [
    ...[...new Set(notions.map(({ notion }) => notion))].map(
      (notion) => `${notion}["${notion}"]`,
    ),
    ...sousModules.map(({ declare }) => boite(declare)),
    ...notions.map(({ notion, vers, to }) => fleche(notion, to, idDe(vers))),
    ...entreEux.map(({ de, vers, to }) => fleche(idDe(de), to, idDe(vers))),
  ];
}

function lignesDehors({ module, voisins, paquets }: Portrait): string[] {
  return [
    ...voisins.map(({ vers }) => boite(vers)),
    ...paquets.map(({ paquet }) => `${idDuPaquet(paquet)}(["${paquet}"])`),
    ...voisins.map(({ vers, to }) => fleche(idDe(module), to, idDe(vers))),
    ...paquets.map(({ paquet, role }) =>
      fleche(idDe(module), role, idDuPaquet(paquet)),
    ),
  ];
}

const LEGENDE =
  "Une flèche va de celui qui dépend vers ce dont il dépend, et dit pourquoi. Une boîte arrondie est un paquet npm.";

function idDe({ dossier }: Declare): string {
  return dossier.replaceAll(/[^A-Za-z0-9]/g, "_");
}

function idDuPaquet(paquet: string): string {
  return `paquet_${paquet.replaceAll(/[^A-Za-z0-9]/g, "_")}`;
}

function boite(declare: Declare): string {
  return `${idDe(declare)}["${declare.module.title}"]`;
}

function fleche(de: string, pourquoi: string, vers: string): string {
  return `${de} -- "${pourquoi.replaceAll('"', "#quot;")}" --> ${vers}`;
}

function tableDesComposants(portrait: Portrait): string[] {
  const lignes: [string, string][] = [
    ...portrait.sousModules.map(({ declare, role }): [string, string] => {
      const lien = relative(portrait.module.dossier, declare.dossier);
      return [`[${declare.module.title}](${lien}/README.md)`, role];
    }),
    ...portrait.paquets.map(({ paquet, role }): [string, string] => [
      `\`${paquet}\` (paquet npm)`,
      role,
    ]),
  ];
  if (lignes.length === 0) return [];
  return ["## Composants", table(["Composant", "Ce qu'il fait ici"], lignes)];
}

/** Une table aux colonnes alignées, comme Biome la formate. */
function table(entetes: [string, string], lignes: [string, string][]): string {
  const largeurs = entetes.map((_, colonne) =>
    Math.max(
      ...[entetes, ...lignes].map((ligne) => ligne[colonne]?.length ?? 0),
    ),
  );
  const ligne = (cellules: string[], remplissage = " ") =>
    `| ${cellules.map((cellule, colonne) => cellule.padEnd(largeurs[colonne] ?? 0, remplissage)).join(" | ")} |`;
  return [
    ligne(entetes),
    ligne(["", ""], "-"),
    ...lignes.map((l) => ligne(l)),
  ].join("\n");
}
