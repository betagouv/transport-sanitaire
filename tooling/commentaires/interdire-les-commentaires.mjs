// absent de la base n'en tolère aucun. Une consigne à un outil (`biome-ignore`,
// `@ts-…`, `#!`, `///`, `@public` pour knip) n'est pas un commentaire.

import { execSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const ts = createRequire(new URL("../../apps/simulateur-eligibilite/package.json", import.meta.url))("typescript");
const BASE = new URL("./base.json", import.meta.url);
const CONSIGNE = /biome-ignore|@vitest-environment|@vite-ignore|^\/\/\s*@ts-|^#!|^\/\/\/|@public/;
const SOURCE = /\.(ts|tsx|mjs|cjs|js)$/;

const ecrire = process.argv.includes("--ecrire");
const base = JSON.parse(readFileSync(BASE, "utf8"));
const comptes = compter();

const hausses = [];
const baisses = [];
for (const [fichier, n] of Object.entries(comptes)) {
  const toleres = base[fichier] ?? 0;
  if (n > toleres) hausses.push(`${fichier} : ${n} commentaires, ${toleres} tolérés`);
  if (n < toleres) baisses.push(fichier);
}
for (const fichier of Object.keys(base)) if (!(fichier in comptes)) baisses.push(fichier);

if (ecrire) {
  writeFileSync(BASE, `${JSON.stringify(comptes, null, 2)}\n`);
  console.log(`Base écrite : ${total(comptes)} commentaires, ${Object.keys(comptes).length} fichiers.`);
} else if (hausses.length > 0) {
  console.error("Les commentaires sont interdits.");
  console.error("Un commentaire qui répète le code se supprime ; un choix non évident va dans docs/.");
  for (const h of hausses) console.error(`  ${h}`);
  process.exit(1);
} else if (baisses.length > 0) {
  console.error("Des fichiers ont perdu des commentaires : resserre la base avec --ecrire.");
  for (const f of baisses) console.error(`  ${f}`);
  process.exit(1);
} else {
  console.log(`Aucun commentaire en trop : ${total(comptes)} commentaires tolérés.`);
}

function compter() {
  const fichiers = execSync("git ls-files --cached --others --exclude-standard", { encoding: "utf8" })
    .split("\n")
    .filter((f) => SOURCE.test(f) && !f.startsWith("tmp/"));
  const comptes = {};
  for (const fichier of fichiers) {
    const n = commentairesDe(fichier);
    if (n > 0) comptes[fichier] = n;
  }
  return comptes;
}

function commentairesDe(fichier) {
  const source = readFileSync(fichier, "utf8");
  const genre = fichier.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const arbre = ts.createSourceFile(fichier, source, ts.ScriptTarget.Latest, true, genre);
  const vus = new Set();
  const visiter = (noeud) => {
    for (const pos of [noeud.getFullStart(), noeud.getEnd()]) {
      for (const c of ts.getLeadingCommentRanges(source, pos) ?? []) vus.add(c.pos + ":" + c.end);
      for (const c of ts.getTrailingCommentRanges(source, pos) ?? []) vus.add(c.pos + ":" + c.end);
    }
    for (const enfant of noeud.getChildren(arbre)) visiter(enfant);
  };
  visiter(arbre);
  let n = 0;
  for (const intervalle of vus) {
    const [debut, fin] = intervalle.split(":").map(Number);
    if (!CONSIGNE.test(source.slice(debut, fin))) n += 1;
  }
  return n;
}

function total(comptes) {
  return Object.values(comptes).reduce((a, b) => a + b, 0);
}
