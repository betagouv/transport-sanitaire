import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import type { DecisionGraphData } from "../core/socle/decision-engine/decision-graph/decision-graph.vo.ts";
import { PublicodesGraphCompiler } from "../core/socle/decision-engine/publicodes-graph-compiler.adapter.ts";

const racine = resolve(dirname(fileURLToPath(import.meta.url)), "..");

for (const yaml of reglesLivrees()) {
  const json = yaml.replace(/\.publicodes$/, ".json");
  const regles = parse(readFileSync(join(racine, yaml), "utf-8"));
  writeFileSync(join(racine, json), `${JSON.stringify(regles, null, 2)}\n`);
  const graphe = yaml.replace(/\.publicodes$/, ".graphe.json");
  writeFileSync(
    join(racine, graphe),
    texteDuGraphe(new PublicodesGraphCompiler(regles).compile()),
  );
  console.log(`${yaml} → ${json}, ${graphe}`);
}

function texteDuGraphe({
  faits,
  domaines,
  rules,
  nodes,
}: DecisionGraphData): string {
  const lignes = (valeurs: string[]) =>
    valeurs.map((v) => `    ${v}`).join(",\n");
  const regles = Object.entries(rules).map(
    ([nom, noeud]) => `${JSON.stringify(nom)}: ${noeud}`,
  );
  const domainesTexte =
    domaines && Object.keys(domaines).length > 0
      ? [
          `  "domaines": {\n${Object.entries(domaines)
            .map(
              ([nom, valeurs]) =>
                `    ${JSON.stringify(nom)}: [\n${valeurs
                  .map((v) => `      ${JSON.stringify(v)}`)
                  .join(",\n")}\n    ]`,
            )
            .join(",\n")}\n  },`,
        ]
      : [];
  return [
    "{",
    `  "faits": [\n${lignes(faits.map((f) => JSON.stringify(f)))}\n  ],`,
    ...domainesTexte,
    `  "rules": {\n${lignes(regles)}\n  },`,
    `  "nodes": [\n${lignes(nodes.map((n) => JSON.stringify(n)))}\n  ]`,
    "}",
    "",
  ].join("\n");
}

function reglesLivrees(): string[] {
  const modeles = "core/models";
  return readdirSync(join(racine, modeles)).flatMap((modele) => {
    const dossier = `${modeles}/${modele}/rules`;
    if (!existsSync(join(racine, dossier))) return [];
    return readdirSync(join(racine, dossier))
      .filter((fichier) => fichier.endsWith(".publicodes"))
      .map((fichier) => `${dossier}/${fichier}`);
  });
}
