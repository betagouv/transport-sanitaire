import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const { nom, contenu } = chunkEntree();
const attendus = interdits();
const fautifs = attendus.filter(([marqueur]) => contenu.includes(marqueur));

console.log(
  `chunk d'entrée : ${nom} (${ko(statSync(join(dist(), nom)).size)})`,
);

if (fautifs.length > 0) {
  console.error(
    `\n✗ Le chunk d'entrée embarque ce qui devait rester à la demande :\n` +
      fautifs.map(([, quoi]) => `  - ${quoi}`).join("\n") +
      `\n\nVérifier qu'aucun \`import\` statique n'a remplacé un \`import()\`.`,
  );
  process.exit(1);
}

console.log(
  `✓ ${attendus.length} modules à la demande absents du chunk d'entrée.`,
);

function interdits(): Array<[marqueur: string, quoi: string]> {
  const marqueurs: Array<[string, string]> = [
    ["PDFDocument", "pdf-lib (remplissage d'un PDF)"],
    ["[modern-screenshot]", "modern-screenshot (photo de la feuille)"],
    [
      "Quelle boisson souhaitez-vous",
      "le modèle de démonstration (son questionnaire)",
    ],
    ["fait_p1_complete", "le modèle de l'éditeur (ses règles et publicodes)"],
    ["resultats-html-patient/2", "le catalogue des textes de R2"],
  ];
  for (const seed of premieresSeeds())
    marqueurs.push([seed, "un catalogue de seeds (developer tools)"]);
  return marqueurs;
}

function premieresSeeds(): string[] {
  const modeles = resolve(dist(), "../../core/models");
  return readdirSync(modeles).flatMap((modele) => {
    const catalogue = join(modeles, modele, "seeds-catalogue.ts");
    if (!existsSync(catalogue)) return [];
    return readFileSync(catalogue, "utf-8").match(/id:\s*"([^"]+)"/)?.[1] ?? [];
  });
}

function chunkEntree(): { nom: string; contenu: string } {
  const nom = readdirSync(dist()).find((f) => /^index-.*\.js$/.test(f));
  if (!nom) {
    throw new Error(
      `Aucun chunk d'entrée dans ${dist()} — lancer \`pnpm build\` d'abord.`,
    );
  }
  return { nom, contenu: readFileSync(join(dist(), nom), "utf-8") };
}

function dist(): string {
  return resolve(dirname(fileURLToPath(import.meta.url)), "../dist/assets");
}

function ko(octets: number): string {
  return `${Math.round(octets / 1024)} ko`;
}
