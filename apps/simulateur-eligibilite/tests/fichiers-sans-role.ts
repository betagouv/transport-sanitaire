import ts from "typescript";
import { astDe } from "./inspection-des-sources";

export function estSansRole(fichier: string): boolean {
  return SANS_ROLE.some((exception) =>
    typeof exception === "string"
      ? exception === fichier
      : exception.test(fichier),
  );
}

export function exporteAutreChoseQueDesConstantes(fichier: string): boolean {
  return astDe(fichier).statements.some(estUnExportQuiNEstPasUneConstante);
}

function estUnExportQuiNEstPasUneConstante(instruction: ts.Statement): boolean {
  if (ts.isExportDeclaration(instruction)) return true;
  const exportee =
    ts.canHaveModifiers(instruction) &&
    ts
      .getModifiers(instruction)
      ?.some(({ kind }) => kind === ts.SyntaxKind.ExportKeyword);
  return (
    Boolean(exportee) &&
    (ts.isTypeAliasDeclaration(instruction) ||
      ts.isInterfaceDeclaration(instruction) ||
      ts.isClassDeclaration(instruction) ||
      ts.isFunctionDeclaration(instruction))
  );
}

const LE_MOTEUR_DU_MODELE_INSTANCIE_UN_ADAPTATEUR =
  /^core\/models\/[^/]+\/cibles\/evaluation\.ts$/;

const SANS_ROLE = [
  /^core\/models\/[^/]+\/besoin\.ts$/,
  LE_MOTEUR_DU_MODELE_INSTANCIE_UN_ADAPTATEUR,
  /^core\/models\/[^/]+\/faits\/lectures-des-faits\.ts$/,
  /^core\/models\/[^/]+\/questions\/(question|reponses)\.ts$/,
  "core/models/eligibilite/r3/s3138g.ts",
  "core/models/eligibilite/r3/s3139h.ts",
  "core/models/eligibilite/r3/s3141.ts",
  "core/models/fake/r3/bon-de-commande.ts",
  /^core\/models\/[^/]+\/seeds-catalogue\.ts$/,
  "front/models/eligibilite/avis.ts",
  "front/models/eligibilite/codes-du-resultat.ts",
  "front/models/eligibilite/indicateur-ald.ts",
  "front/models/eligibilite/r3/documents.ts",
  "front/models/eligibilite/r3/rubriques/identite.ts",
  "front/models/eligibilite/r3/rubriques/texte-medical.ts",
  "front/models/eligibilite/r3/rubriques/urgence.ts",
  "front/models/eligibilite/r3/s3138g/s3138g.ts",
  "front/models/eligibilite/r3/s3139h/s3139h.ts",
  "front/models/eligibilite/r3/s3141/s3141.ts",
  "front/models/fake/bon-de-commande.ts",
  "front/socle/deployed-version.ts",
];
