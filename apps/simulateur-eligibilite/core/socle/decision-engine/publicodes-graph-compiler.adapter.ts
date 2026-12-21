import Engine, { type ASTNode, type ParsedRules } from "publicodes";
import { DecisionDiagram } from "./decision-graph/decision-diagram.service.ts";
import {
  type DecisionGraphData,
  type GraphNode,
  isTest,
  type RuleValue,
} from "./decision-graph/decision-graph.vo.ts";
import type { Rules } from "./publicodes-decision-engine.adapter.ts";
import { DomainesDesFaits } from "./publicodes-domaines-des-faits.adapter.ts";

export class PublicodesGraphCompiler {
  readonly #compiled = new Map<string, number>();
  readonly #rules: ParsedRules<string>;
  readonly #faits: readonly string[];
  readonly #domaines: ReadonlyMap<string, readonly string[]>;
  readonly #graph: DecisionDiagram;

  constructor(rules: Rules) {
    this.#rules = new Engine(rules).getParsedRules();
    this.#faits = Object.keys(this.#rules).filter((name) =>
      isFait(this.#rules, name),
    );
    this.#domaines = DomainesDesFaits.de(this.#rules, this.#faits);
    this.#graph = new DecisionDiagram(
      new Map(
        [...this.#domaines].map(([nom, valeurs]) => [
          this.#faits.indexOf(nom),
          valeurs,
        ]),
      ),
    );
  }

  compile(): DecisionGraphData {
    const roots = Object.keys(this.#rules)
      .filter((name) => !this.#faits.includes(name))
      .map((name) => [name, this.#rule(name)] as const);
    const donnees = reachableFrom(roots, this.#faits, this.#graph.nodes);
    if (this.#domaines.size === 0) return donnees;
    return {
      ...donnees,
      domaines: Object.fromEntries(
        [...this.#domaines].sort(([a], [b]) => a.localeCompare(b)),
      ),
    };
  }

  #rule(name: string): number {
    const fait = this.#faits.indexOf(name);
    if (fait >= 0) {
      const domaine = this.#domaines.get(name);
      return domaine
        ? this.#graph.faitValeur(fait, domaine)
        : this.#graph.fait(fait);
    }
    if (name.endsWith(" . $SITUATION")) return this.#graph.leaf(undefined);
    const known = this.#compiled.get(name);
    if (known !== undefined) return known;
    const rule = this.#rules[name];
    if (!rule) throw new Error(`La règle « ${name} » n'existe pas.`);
    const id = this.#node(rule.explanation.valeur, name);
    this.#compiled.set(name, id);
    return id;
  }
  #node(node: ASTNode, rule: string): number {
    switch (node.nodeKind) {
      case "constant":
        return this.#graph.leaf(node.nodeValue as RuleValue);
      case "reference":
        return this.#rule(node.dottedName ?? "");
      case "est non défini":
        return this.#graph.apply("nd", isUndefined, [
          this.#node(node.explanation, rule),
        ]);
      case "condition": {
        const { si, alors, sinon } = node.explanation;
        const ids = [si, alors, sinon].map((n) => this.#node(n, rule));
        return this.#graph.apply("si", ifThen, ids);
      }
      case "operation":
        return this.#operation(node, rule);
      case "variations":
        return this.#variations(node, rule);
      default:
        throw unsupported(node.nodeKind, rule);
    }
  }

  #operation(node: ASTNode<"operation">, rule: string): number {
    const combine = { et: and, ou: or, "=": equal, "!=": different }[
      node.operationKind as string
    ];
    if (!combine) throw unsupported(`opération ${node.operationKind}`, rule);
    const ids = node.explanation.map((n) => this.#node(n, rule));
    return this.#graph.apply(node.operationKind, combine, ids);
  }

  #variations(node: ASTNode<"variations">, rule: string): number {
    return node.explanation.reduceRight(
      (sinon, { condition, consequence }) =>
        this.#graph.apply("si", ifThen, [
          this.#node(condition, rule),
          this.#node(consequence, rule),
          sinon,
        ]),
      this.#graph.leaf(null),
    );
  }
}

function isFait(rules: ParsedRules<string>, name: string): boolean {
  const rule = rules[name];
  if (!rule) return false;
  const valeur = rule.explanation.valeur;
  const sansFormule =
    valeur.nodeKind === "condition" &&
    valeur.explanation.alors.nodeKind === "constant" &&
    valeur.explanation.alors.nodeValue === undefined;
  const type = (rule.rawNode as { type?: unknown }).type;
  if (sansFormule && type !== undefined && type !== "booléen") {
    throw new Error(
      `Le fait « ${name} » est de type « ${type} » : le graphe ne connaît que oui, non ou rien.`,
    );
  }
  return sansFormule;
}

function and(...values: RuleValue[]): RuleValue {
  if (values.some((v) => v === false || v === null)) return false;
  return values.some((v) => v === undefined) ? undefined : true;
}

function or(...values: RuleValue[]): RuleValue {
  if (values.some((v) => v === true)) return true;
  return values.some((v) => v === undefined) ? undefined : false;
}

function equal(a: RuleValue, b: RuleValue): RuleValue {
  return a === undefined || b === undefined ? undefined : a === b;
}

function different(a: RuleValue, b: RuleValue): RuleValue {
  return a === undefined || b === undefined ? undefined : a !== b;
}

function ifThen(si: RuleValue, alors: RuleValue, sinon: RuleValue): RuleValue {
  if (si === undefined) return undefined;
  return si === true ? alors : sinon;
}

function isUndefined(value: RuleValue): RuleValue {
  return value === undefined;
}

function unsupported(mechanism: string, rule: string): Error {
  return new Error(
    `Le graphe ne sait pas traduire « ${mechanism} » (règle « ${rule} »). ` +
      "Ajoute-le au compilateur, avec son cas dans l'oracle.",
  );
}

function reachableFrom(
  roots: readonly (readonly [string, number])[],
  faits: readonly string[],
  nodes: readonly GraphNode[],
): DecisionGraphData {
  const reached = new Set<number>();
  const visit = (id: number) => {
    if (reached.has(id)) return;
    reached.add(id);
    const node = nodes[id];
    if (node && isTest(node)) node.slice(1).forEach(visit);
  };
  for (const [, id] of roots) visit(id);
  const kept = [...reached].sort((a, b) => a - b);
  const renumber = new Map(kept.map((id, index) => [id, index]));
  const at = (id: number) => renumber.get(id) as number;
  return {
    faits,
    rules: Object.fromEntries(roots.map(([name, id]) => [name, at(id)])),
    nodes: kept.map((id) => {
      const node = nodes[id] as GraphNode;
      return isTest(node) ? [node[0], ...node.slice(1).map(at)] : node;
    }),
  };
}
