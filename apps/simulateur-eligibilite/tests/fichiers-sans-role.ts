// Les fichiers du simulateur qui n'ont aucun rôle de la table de QUAL-018, et
// ce qu'ils n'ont pas le droit d'exporter (`roles-par-suffixe.test.ts`).

import ts from "typescript";
import { astDe } from "./inspection-des-sources";

/** Ce fichier est-il nommé dans `SANS_ROLE` ? */
export function estSansRole(fichier: string): boolean {
  return SANS_ROLE.some((exception) =>
    typeof exception === "string"
      ? exception === fichier
      : exception.test(fichier),
  );
}

/** Ce fichier exporte-t-il un type, une classe, une fonction ou un réexport ? */
export function exporteAutreChoseQueDesConstantes(fichier: string): boolean {
  return astDe(fichier).statements.some(estUnExportQuiNEstPasUneConstante);
}

// ---- implémentation ----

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

// Ce qui n'a aucun rôle de la table, et reste sans suffixe (QUAL-018) : la
// déclaration d'un modèle qui n'est ni un fait ni une question, ou des valeurs
// qui ne sont pas une liste fermée. Chacun se nomme ici avec ce qu'il déclare,
// et n'exporte que des constantes : un type va dans un `.types.ts`, un calcul
// dans la classe d'un `.service.ts`.
const SANS_ROLE = [
  // le besoin dit en Q0.1 : une lecture des réponses
  /^core\/models\/[^/]+\/besoin\.ts$/,
  // le moteur de décision du modèle, câblé sur ses règles : il instancie un
  // adaptateur, ce qu'un service ne peut pas faire (ARCH-004), et le donne au
  // service qui en a besoin
  /^core\/models\/[^/]+\/cibles\/evaluation\.ts$/,
  // les lectures et les règles que plusieurs faits partagent
  /^core\/models\/[^/]+\/faits\/communs\.ts$/,
  // les constructeurs de questions et les lectures de réponses du modèle : des
  // instances du socle, réglées sur ses types
  /^core\/models\/[^/]+\/questions\/(question|reponses)\.ts$/,
  // ce que vaut chaque entrée d'un document de R3 : une déclaration `CerfaMapping`
  "core/models/eligibilite/r3/s3138g.ts",
  "core/models/eligibilite/r3/s3139h.ts",
  "core/models/eligibilite/r3/s3141.ts",
  "core/models/fake/r3/bon-de-commande.ts",
  // les situations de référence : une table de valeurs, pas une liste fermée
  /^core\/models\/[^/]+\/seeds-catalogue\.ts$/,
  // ce que le modèle de l'éditeur déclare à l'écran : l'avis, l'indicateur
  // d'ALD, les codes du résultat
  "front/models/eligibilite/avis.ts",
  "front/models/eligibilite/codes-du-resultat.ts",
  "front/models/eligibilite/indicateur-ald.ts",
  // où chaque entrée d'un document s'écrit dans son gabarit : une déclaration
  // `Cerfa`, et les réglages d'écran de l'urgence et du texte médical
  "front/models/eligibilite/r3/documents.ts",
  "front/models/eligibilite/r3/rubriques/texte-medical.ts",
  "front/models/eligibilite/r3/rubriques/urgence.ts",
  "front/models/eligibilite/r3/s3138g/s3138g.ts",
  "front/models/eligibilite/r3/s3139h/s3139h.ts",
  "front/models/eligibilite/r3/s3141/s3141.ts",
  "front/models/fake/bon-de-commande.ts",
  // la version et le commit que le build inscrit : deux valeurs, pas une liste
  "front/socle/deployed-version.ts",
];
