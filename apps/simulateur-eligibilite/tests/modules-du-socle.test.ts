import { existsSync, readdirSync } from "node:fs";
import { basename, join } from "node:path";
import { describe, expect, it } from "vitest";
import { importsDe, racine, sources } from "./inspection-des-sources";

const SOCLE = ["front/socle", "core/socle"];

const MODULES = SOCLE.flatMap((socle) =>
  readdirSync(join(racine, socle), { withFileTypes: true })
    .filter((entree) => entree.isDirectory())
    .map((entree) => `${socle}/${entree.name}`),
);

const PORTES = [
  "core/socle/decision-engine/publicodes-decision-engine.adapter",
  "core/socle/decision-engine/publicodes-graph-compiler.adapter",
];

const moduleDe = (fichier: string) =>
  MODULES.find(
    (module) => fichier === module || fichier.startsWith(`${module}/`),
  ) ?? null;
const sansExtension = (cible: string) => cible.replace(/\.tsx?$/, "");
const unAutreFichier = (cible: string) => /\.(?!tsx?$)\w+$/.test(cible);

const testsDu = (module: string) => `tests/socle/${basename(module)}/`;

describe("les modules du socle", () => {
  it("chaque module a son index", () => {
    expect(
      MODULES.filter(
        (module) => !existsSync(join(racine, `${module}/index.ts`)),
      ),
      "Un module du socle est un dossier direct de `core/socle/` ou " +
        "`front/socle/`. Son `index.ts` est son contrat : ce qu'il promet au " +
        "reste du socle, et rien d'autre. Sans lui, il faut lire tout le " +
        "dossier pour savoir ce qui s'y lit de l'extérieur.",
    ).toEqual([]);
  });

  it("hors d'un module, on n'importe que son index", () => {
    const profonds = sources("core", "front", "server", "tests").flatMap(
      (fichier) =>
        importsDe(fichier)
          .filter((cible) => contourneUnIndex(fichier, cible))
          .map((cible) => `${fichier} → ${cible}`),
    );
    expect(
      profonds,
      "L'index d'un module dit ce qu'il promet. Un import plus profond lie " +
        "l'importeur à un détail du module, qui ne peut plus changer sans le " +
        "casser, et personne ne voit que ce détail est lu de l'extérieur. " +
        "S'il manque quelque chose, ajoute-le à l'index. Seuls les tests du " +
        "module (`tests/socle/<module>/`) lisent ses fichiers en direct.",
    ).toEqual([]);
  });

  it("deux modules ne dépendent pas l'un de l'autre", () => {
    expect(
      cycles(),
      "Deux modules qui s'importent l'un l'autre n'en font qu'un : aucun ne " +
        "se comprend ni ne se charge sans l'autre, et l'ordre de chargement " +
        "décide de ce qui casse. Celui du dessous déclare ce qu'il attend " +
        "(un port, un type de ce qu'il lit), celui du dessus le fournit.",
    ).toEqual([]);
  });
});

function cycles(): string[] {
  const importes = new Map(
    MODULES.map((module) => [
      module,
      new Set(
        sources(module)
          .flatMap((fichier) => importsDe(fichier).map(moduleDe))
          .filter((cible) => cible !== null && cible !== module),
      ),
    ]),
  );
  const depuis = (chemin: string[]): string[] => {
    const [depart] = chemin;
    return [...(importes.get(chemin.at(-1) ?? "") ?? [])].flatMap((cible) => {
      if (cible === depart) return [[...chemin, cible].join(" → ")];
      if (!cible || chemin.includes(cible) || cible < `${depart}`) return [];
      return depuis([...chemin, cible]);
    });
  };
  return MODULES.flatMap((module) => depuis([module]));
}

function contourneUnIndex(fichier: string, cible: string): boolean {
  const module = moduleDe(cible);
  if (!module || moduleDe(fichier) === module) return false;
  if (fichier.startsWith(testsDu(module)) || unAutreFichier(cible))
    return false;
  const sans = sansExtension(cible);
  return (
    sans !== module && sans !== `${module}/index` && !PORTES.includes(sans)
  );
}
