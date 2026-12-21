import type { ASTNode, ParsedRules } from "publicodes";

type Usages = { readonly valeurs: Set<string>; booleen: boolean };

type UsageComparaison = {
  readonly fait: string;
  readonly valeur: boolean | string;
};

type AucuneComparaison = undefined;

export class DomainesDesFaits {
  static de(
    rules: ParsedRules<string>,
    faits: readonly string[],
  ): ReadonlyMap<string, readonly string[]> {
    const usages = new Map<string, Usages>();
    for (const nom of Object.keys(rules)) {
      if (faits.includes(nom)) continue;
      const rule = rules[nom];
      if (rule) visiterUsages(rule.explanation.valeur, faits, usages);
    }
    const domaines = new Map<string, readonly string[]>();
    for (const [nom, usage] of usages) {
      if (usage.valeurs.size === 0) continue;
      if (usage.booleen) {
        throw new Error(
          `Le fait « ${nom} » est lu à la fois comme un booléen et comparé à des chaînes.`,
        );
      }
      domaines.set(nom, [...usage.valeurs].sort());
    }
    return domaines;
  }
}

function visiterUsages(
  node: ASTNode,
  faits: readonly string[],
  usages: Map<string, Usages>,
): void {
  switch (node.nodeKind) {
    case "reference": {
      const nom = node.dottedName ?? "";
      if (faits.includes(nom)) marquerBoolean(nom, usages);
      return;
    }
    case "constant":
    case "est non défini":
      return;
    case "condition": {
      const { si, alors, sinon } = node.explanation;
      visiterUsages(si, faits, usages);
      visiterUsages(alors, faits, usages);
      visiterUsages(sinon, faits, usages);
      return;
    }
    case "variations": {
      for (const { condition, consequence } of node.explanation) {
        visiterUsages(condition, faits, usages);
        visiterUsages(consequence, faits, usages);
      }
      return;
    }
    case "operation":
      visiterOperation(node, faits, usages);
      return;
    default:
      throw genreNonLu(node);
  }
}

function genreNonLu(node: ASTNode): Error {
  const genre = String((node as { nodeKind?: unknown }).nodeKind);
  return new Error(
    `Le genre de nœud « ${genre} » n'est pas lu par les domaines des faits.`,
  );
}

function visiterOperation(
  node: ASTNode<"operation">,
  faits: readonly string[],
  usages: Map<string, Usages>,
): void {
  const comparateurs =
    node.operationKind === "=" || node.operationKind === "!=";
  if (comparateurs && node.explanation.length === 2) {
    const [gauche, droite] = node.explanation;
    const usage = usageCompare(gauche, droite, faits);
    if (usage) {
      const { fait, valeur } = usage;
      if (typeof valeur === "string") marquerValeur(fait, valeur, usages);
      else marquerBoolean(fait, usages);
      return;
    }
  }
  for (const operand of node.explanation) visiterUsages(operand, faits, usages);
}

function usageCompare(
  gauche: ASTNode,
  droite: ASTNode,
  faits: readonly string[],
): UsageComparaison | AucuneComparaison {
  const coteGauche = coteDuFait(gauche, droite, faits);
  if (coteGauche) return coteGauche;
  const coteDroite = coteDuFait(droite, gauche, faits);
  return coteDroite;
}

function coteDuFait(
  peutEtreFait: ASTNode,
  peutEtreConstant: ASTNode,
  faits: readonly string[],
): UsageComparaison | AucuneComparaison {
  if (peutEtreFait.nodeKind !== "reference") return undefined;
  const fait = peutEtreFait.dottedName ?? "";
  if (!faits.includes(fait)) return undefined;
  if (peutEtreConstant.nodeKind !== "constant") return undefined;
  const valeur = peutEtreConstant.nodeValue;
  if (typeof valeur !== "string" && typeof valeur !== "boolean")
    return undefined;
  return { fait, valeur };
}

function marquerValeur(
  fait: string,
  valeur: string,
  usages: Map<string, Usages>,
): void {
  usagesDe(fait, usages).valeurs.add(valeur);
}

function marquerBoolean(fait: string, usages: Map<string, Usages>): void {
  usagesDe(fait, usages).booleen = true;
}

function usagesDe(fait: string, usages: Map<string, Usages>): Usages {
  const connu = usages.get(fait);
  if (connu) return connu;
  const usage = { valeurs: new Set<string>(), booleen: false };
  usages.set(fait, usage);
  return usage;
}
