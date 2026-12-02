// Écrit le texte du `README.md` d'un module d'après sa déclaration (ADR-0043) :
// son titre, sa description, ses composants, et qui s'appuie sur qui.

import { basename, relative } from "node:path";
import type { Module } from "../shared/module.vo.ts";

/** Un module déclaré, et le dossier où son `index.ts` le déclare. */
export type Declare = { dossier: string; module: Module };

/** Un composant déclaré. Un sous-module introuvable vaut `null`. */
export type Composant =
  | { role: string; sousModule: Declare | null; nom: string }
  | { role: string; paquet: string };

/** Un dossier qui en importe un autre. */
export type Dependance = { de: string; vers: string };

/** Le `README.md` d'un module, tel qu'il doit être sur le disque. */
export function readmeDe(
  declare: Declare,
  composants: Composant[],
  dependances: Dependance[],
): string {
  return [
    `<!-- Généré depuis \`index.ts\` par \`${COMMANDE}\` : ne pas modifier à la main. -->`,
    `# ${declare.module.title}`,
    declare.module.description,
    ...schema(declare, composants, dependances),
    ...tableDesComposants(declare.dossier, composants),
  ]
    .join("\n\n")
    .concat("\n");
}

// ---- implémentation ----

const COMMANDE = "pnpm --filter simulateur-eligibilite generer-modules-docs";

function tableDesComposants(
  dossier: string,
  composants: Composant[],
): string[] {
  if (composants.length === 0) return [];
  const lignes = composants.map((composant): [string, string] => {
    if ("paquet" in composant)
      return [`\`${composant.paquet}\` (paquet npm)`, composant.role];
    const { sousModule, nom, role } = composant;
    if (!sousModule) return [`\`${nom}\``, role];
    const lien = `${relative(dossier, sousModule.dossier)}/README.md`;
    return [`[${sousModule.module.title}](${lien})`, role];
  });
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

/**
 * Le module et ses composants, en boîtes. Une flèche pleine part du module et
 * porte le rôle déclaré du composant. Une flèche en pointillé relie deux
 * sous-modules dont l'un importe l'autre.
 */
function schema(
  declare: Declare,
  composants: Composant[],
  dependances: Dependance[],
): string[] {
  if (composants.length === 0) return [];
  const boites = composants.map((composant) => ({
    id: idDe(composant),
    boite: boiteDe(composant),
    role: composant.role.replaceAll('"', "#quot;"),
  }));
  const sousModules = composants.flatMap((composant) =>
    "nom" in composant && composant.sousModule
      ? [composant.sousModule.dossier]
      : [],
  );
  const entreEux = dependances.filter(
    ({ de, vers }) => sousModules.includes(de) && sousModules.includes(vers),
  );
  return [
    "## Schéma",
    "Une flèche pleine dit ce qu'un composant fait pour le module. Une flèche en pointillé relie deux composants dont l'un importe l'autre.",
    [
      "```mermaid",
      "graph TD",
      `  module["${declare.module.title}"]`,
      ...boites.map(({ boite }) => `  ${boite}`),
      ...boites.map(({ id, role }) => `  module -- "${role}" --> ${id}`),
      ...entreEux.map(
        ({ de, vers }) => `  ${idDuDossier(de)} -.-> ${idDuDossier(vers)}`,
      ),
      "```",
    ].join("\n"),
  ];
}

function idDuDossier(dossier: string): string {
  return basename(dossier).replaceAll("-", "_");
}

function idDe(composant: Composant): string {
  if ("paquet" in composant)
    return `paquet_${composant.paquet.replaceAll(/[^A-Za-z0-9]/g, "_")}`;
  return composant.sousModule
    ? idDuDossier(composant.sousModule.dossier)
    : composant.nom;
}

/** Un sous-module est un rectangle, un paquet npm une boîte arrondie. */
function boiteDe(composant: Composant): string {
  if ("paquet" in composant)
    return `${idDe(composant)}(["${composant.paquet} (paquet npm)"])`;
  const titre = composant.sousModule?.module.title ?? composant.nom;
  return `${idDe(composant)}["${titre}"]`;
}
