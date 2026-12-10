import { basename } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import {
  astDe,
  resoudre,
  sources,
  specificateursDe,
  texteDe,
} from "./inspection-des-sources";

const RACINES = ["front", "core", "server", "shared", "tooling"];
const NOMMES = [...RACINES, "tests"];
const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const PASCAL = /^[A-Z][A-Za-z0-9]*$/;

describe("un fichier se lit comme son contrat", () => {
  it("les helpers privés sont des fonctions hoistées", () => {
    const fleches = sources(...RACINES).flatMap(fonctionsPriveesEnFleche);
    expect(
      fleches,
      "Un privé sous le marqueur d'implémentation est appelé depuis plus " +
        "haut : en `const` fléché, il n'existe pas encore au moment de " +
        "l'appel (erreur TDZ à l'exécution, que le typecheck ne voit pas). " +
        "Écris `function nom(…) {}`, qui est hoistée.",
    ).toEqual([]);
  });
});

describe("un nom dit une intention", () => {
  it("aucun fichier ne porte un nom de catégorie", () => {
    const categories = /^(utils?|helpers?|commun|acces|shared|misc|divers)$/i;
    const fautifs = sources(...RACINES).filter((fichier) =>
      categories.test(basename(fichier).replace(/\.tsx?$/, "")),
    );
    expect(
      fautifs,
      "Un fichier est nommé d'après une feature, pas d'après une catégorie. " +
        "Si le nom a besoin d'`utils`, `helpers`, `commun` ou `acces` pour " +
        "fonctionner, le fichier n'a pas d'intention et son contenu " +
        "appartient à ses appelants.",
    ).toEqual([]);
  });
});

describe("une absence dit ce qu'elle veut dire", () => {
  it("aucun retour ne finit par un `undefined` sans nom", () => {
    const anonymes = sources(...RACINES).flatMap(retoursSansNom);
    expect(
      anonymes,
      "Un retour qui peut manquer nomme son absence (QUAL-017) : " +
        "`number | DoesNotFit`, pas `number | undefined`. Le même sens " +
        "prend le même nom, et le type dit en une phrase ce qui manque.",
    ).toEqual([]);
  });
});

describe("un nom s'écrit d'une seule façon", () => {
  it("les dossiers sont en kebab-case", () => {
    const dossiers = new Set(
      sources(...NOMMES).flatMap((fichier) => fichier.split("/").slice(0, -1)),
    );
    expect(
      [...dossiers].filter((dossier) => !KEBAB.test(dossier)),
      "Un dossier s'écrit en minuscules, ses mots séparés par des tirets : " +
        "`developer-tools`, et non `developerTools`. Deux façons d'écrire " +
        "obligent à vérifier laquelle à chaque import.",
    ).toEqual([]);
  });

  it("les fichiers aussi, sauf un composant React", () => {
    const fautifs = sources(...NOMMES).filter(
      (fichier) =>
        !(estUnComposant(fichier) ? PASCAL : KEBAB).test(nomDe(fichier)),
    );
    expect(
      fautifs,
      "Un fichier s'écrit en kebab-case : `question/asked/answer-problem.vo.ts`, " +
        "`footer.test.tsx`. Seule exception, le `.tsx` qui exporte un " +
        "composant React porte le nom de ce qu'il exporte, en PascalCase : " +
        "`Footer.tsx`. Un fichier de test ou un point d'entrée n'est pas un " +
        "composant.",
    ).toEqual([]);
  });
});

describe("les extensions d'import suivent le runtime", () => {
  const depuisNode = joignablesDepuisNode();

  it("tout ce que Node peut atteindre importe avec l'extension", () => {
    const sans = [...depuisNode].flatMap((fichier) =>
      importsTypeScript(fichier)
        .filter(({ specificateur }) => !/\.tsx?$/.test(specificateur))
        .map(({ specificateur }) => `${fichier} → ${specificateur}`),
    );
    expect(
      sans,
      "Ce fichier est atteignable depuis Node (`core/`, `server/`, " +
        "`shared/`, `tooling/`, ou ce qu'ils tirent dans " +
        "`front/`). Node ne résout pas les extensions : écris `.ts` / `.tsx`, " +
        "sinon l'import casse à l'exécution — sans que Vite ni `tsc` le voient.",
    ).toEqual([]);
  });

  it("le reste du front importe sans extension", () => {
    const avec = sources("front")
      .filter((fichier) => !depuisNode.has(fichier))
      .flatMap((fichier) =>
        importsTypeScript(fichier)
          .filter(
            ({ specificateur, cible }) =>
              /\.tsx?$/.test(specificateur) && !depuisNode.has(cible),
          )
          .map(({ specificateur }) => `${fichier} → ${specificateur}`),
      );
    expect(
      avec,
      "Ce fichier n'est bundlé que par Vite, qui résout les extensions : les " +
        "omettre garde une seule convention par côté, au lieu d'un mélange " +
        "qu'on ne peut plus relire.",
    ).toEqual([]);
  });
});

function nomDe(fichier: string): string {
  return basename(fichier).split(".")[0] ?? "";
}

function estUnComposant(fichier: string): boolean {
  return (
    /(?<!\.test)\.tsx$/.test(fichier) &&
    /^export function [A-Z]/m.test(texteDe(fichier))
  );
}

function fonctionsPriveesEnFleche(fichier: string): string[] {
  const source = astDe(fichier);
  return source.statements
    .filter(ts.isVariableStatement)
    .filter((noeud) => !estExporte(noeud))
    .flatMap((noeud) => noeud.declarationList.declarations)
    .filter(({ initializer }) => initializer && estUneFonction(initializer))
    .map(({ name, pos }) => {
      const { line } = source.getLineAndCharacterOfPosition(pos);
      return `${fichier}:${line + 1} — ${name.getText(source)}`;
    });
}

function retoursSansNom(fichier: string): string[] {
  const source = astDe(fichier);
  const trouves: string[] = [];
  const visiter = (noeud: ts.Node): void => {
    const retour = ts.isFunctionLike(noeud) ? noeud.type : undefined;
    if (retour && ts.isUnionTypeNode(retour) && avecUndefined(retour)) {
      const { line } = source.getLineAndCharacterOfPosition(retour.getStart());
      trouves.push(`${fichier}:${line + 1} — ${retour.getText(source)}`);
    }
    ts.forEachChild(noeud, visiter);
  };
  visiter(source);
  return trouves;
}

function avecUndefined(union: ts.UnionTypeNode): boolean {
  return union.types.some(
    (type) => type.kind === ts.SyntaxKind.UndefinedKeyword,
  );
}

function joignablesDepuisNode(): Set<string> {
  const atteints = new Set(sources("core", "server", "shared", "tooling"));
  const aVisiter = [...atteints];
  while (aVisiter.length > 0) {
    const fichier = aVisiter.pop() as string;
    for (const { cible } of importsTypeScript(fichier)) {
      if (atteints.has(cible)) continue;
      atteints.add(cible);
      aVisiter.push(cible);
    }
  }
  return atteints;
}

function importsTypeScript(
  fichier: string,
): Array<{ specificateur: string; cible: string }> {
  return specificateursDe(fichier).flatMap((specificateur) => {
    const cible = resoudre(fichier, specificateur);
    return cible ? [{ specificateur, cible }] : [];
  });
}

function estExporte(noeud: ts.Node): boolean {
  return (
    (ts.getCombinedModifierFlags(noeud as ts.Declaration) &
      ts.ModifierFlags.Export) !==
    0
  );
}

function estUneFonction(noeud: ts.Node): boolean {
  return ts.isArrowFunction(noeud) || ts.isFunctionExpression(noeud);
}
