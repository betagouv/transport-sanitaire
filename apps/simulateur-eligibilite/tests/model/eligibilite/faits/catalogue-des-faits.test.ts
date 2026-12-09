import ts from "typescript";
import { describe, expect, it } from "vitest";
import { FAITS } from "../../../../core/models/eligibilite/faits/noms.constants";
import { astDe, sources } from "../../../inspection-des-sources";

const DOSSIER = "core/models/eligibilite/faits";
const ETAPE = [
  "noms.constants",
  "index",
  "preconisation.service",
  "lectures-des-faits",
].map((fichier) => `${DOSSIER}/${fichier}.ts`);

const sansPrefixe = (fait: string) => fait.replace(/^fait_/, "");
const fichierDe = (fait: string) =>
  `${DOSSIER}/${sansPrefixe(fait).replaceAll("_", "-")}.fait.ts`;
const declarationDe = (fait: string) =>
  sansPrefixe(fait).replace(/_(.)/g, (_, initiale: string) =>
    initiale.toUpperCase(),
  );

describe("le catalogue des faits", () => {
  it("à chaque fait répond un fichier, et à chaque fichier un fait", () => {
    expect(
      sources(DOSSIER)
        .filter((fichier) => !ETAPE.includes(fichier))
        .sort(),
      "Un fait se trouve par son nom : `fait_distance_plus_50` vit dans " +
        "`faits/distance-plus-50.fait.ts`. Un fichier sans fait n'a pas sa place " +
        "ici : ce que plusieurs faits lisent va dans `faits/lectures-des-faits.ts`.",
    ).toEqual(FAITS.map(fichierDe).sort());
  });

  it.each(FAITS)("%s n'exporte que sa déclaration", (fait) => {
    expect(
      exportsDe(fichierDe(fait)),
      "Le fichier d'un fait n'exporte que sa déclaration, au nom du fait en " +
        "camelCase. Ce qu'il est seul à lire reste privé. Ce que d'autres lisent va dans `lectures-des-faits.ts`.",
    ).toEqual([declarationDe(fait)]);
  });
});

function exportsDe(fichier: string): string[] {
  return astDe(fichier).statements.filter(estExporte).flatMap(nomsDe);
}

function estExporte(instruction: ts.Statement): boolean {
  if (ts.isExportDeclaration(instruction)) return true;
  return (
    ts.canHaveModifiers(instruction) &&
    (ts.getModifiers(instruction) ?? []).some(
      (modificateur) => modificateur.kind === ts.SyntaxKind.ExportKeyword,
    )
  );
}

function nomsDe(instruction: ts.Statement): string[] {
  if (ts.isVariableStatement(instruction))
    return instruction.declarationList.declarations.map((declaration) =>
      declaration.name.getText(),
    );
  if (ts.isExportDeclaration(instruction))
    return [instruction.exportClause?.getText() ?? "*"];
  const nom = (instruction as { name?: ts.Identifier }).name;
  return [nom?.getText() ?? "default"];
}
