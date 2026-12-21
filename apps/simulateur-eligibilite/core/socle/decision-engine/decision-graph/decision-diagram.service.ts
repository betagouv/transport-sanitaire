import {
  branchOf,
  type DecisionGraphData,
  type FaitValue,
  type GraphNode,
  isTest,
  type RuleValue,
} from "./decision-graph.vo.ts";

export type FixedFaits = ReadonlyMap<number, FaitValue>;

export class DecisionDiagram {
  readonly nodes: GraphNode[] = [];
  readonly #domaines: ReadonlyMap<number, readonly string[]>;
  readonly #unique = new Map<string, number>();
  readonly #memo = new Map<string, number>();

  constructor(domaines: ReadonlyMap<number, readonly string[]> = new Map()) {
    this.#domaines = domaines;
  }

  static of(data: DecisionGraphData): DecisionDiagram {
    const domaines = new Map<number, readonly string[]>();
    for (const [nom, valeurs] of Object.entries(data.domaines ?? {})) {
      const fait = data.faits.indexOf(nom);
      if (fait >= 0) domaines.set(fait, valeurs);
    }
    const diagram = new DecisionDiagram(domaines);
    for (const node of data.nodes) {
      if (isTest(node)) diagram.#test(node[0], node.slice(1));
      else diagram.leaf(node.value);
    }
    if (diagram.nodes.length !== data.nodes.length) {
      throw new Error("Le graphe a des nœuds en double : il n'est pas réduit.");
    }
    return diagram;
  }

  leaf(value: RuleValue): number {
    const key = value === undefined ? "=" : `=${JSON.stringify(value)}`;
    return this.#intern(key, () => (value === undefined ? {} : { value }));
  }

  fait(fait: number): number {
    return this.#test(fait, [
      this.leaf(true),
      this.leaf(false),
      this.leaf(undefined),
    ]);
  }

  faitValeur(fait: number, valeurs: readonly string[]): number {
    return this.#test(fait, [
      ...valeurs.map((valeur) => this.leaf(valeur)),
      this.leaf(undefined),
    ]);
  }

  apply(
    operation: string,
    combine: (...values: RuleValue[]) => RuleValue,
    ids: readonly number[],
  ): number {
    const key = `${operation}|${ids.join(",")}`;
    const known = this.#memo.get(key);
    if (known !== undefined) return known;
    const nodes = ids.map((id) => this.#at(id));
    const tested = nodes.flatMap((node) => (isTest(node) ? [node[0]] : []));
    const result =
      tested.length === 0
        ? this.leaf(combine(...nodes.map((node) => (node as Leaf).value)))
        : this.#branch(operation, combine, ids, nodes, Math.min(...tested));
    this.#memo.set(key, result);
    return result;
  }

  restrict(id: number, fixed: FixedFaits): number {
    return this.#restricted(id, fixed, new Map());
  }

  restrictorTo(fixed: FixedFaits): (id: number) => number {
    const known = new Map<number, number>();
    return (id) => this.#restricted(id, fixed, known);
  }

  testedFaits(...ids: readonly number[]): ReadonlySet<number> {
    const tested = new Set<number>();
    this.#visit(ids, (node) => isTest(node) && tested.add(node[0]));
    return tested;
  }

  valuesOf(id: number): ReadonlySet<RuleValue> {
    const values = new Set<RuleValue>();
    this.#visit([id], (node) => isTest(node) || values.add(node.value));
    return values;
  }

  #visit(ids: readonly number[], see: (node: GraphNode) => unknown) {
    const seen = new Set<number>();
    const pending = [...ids];
    for (let next = pending.pop(); next !== undefined; next = pending.pop()) {
      if (seen.has(next)) continue;
      seen.add(next);
      const node = this.#at(next);
      see(node);
      if (isTest(node)) pending.push(...node.slice(1));
    }
  }

  #branch(
    operation: string,
    combine: (...values: RuleValue[]) => RuleValue,
    ids: readonly number[],
    nodes: readonly GraphNode[],
    fait: number,
  ): number {
    const branched = nodes.find(
      (node): node is Extract<GraphNode, readonly unknown[]> =>
        isTest(node) && node[0] === fait,
    );
    if (!branched) {
      throw new Error(`Aucun nœud ne teste le fait ${fait} à brancher.`);
    }
    const count = branched.length - 1;
    const kids = Array.from({ length: count }, (_, answer) =>
      this.apply(
        operation,
        combine,
        ids.map((id) => {
          const node = this.#at(id);
          return isTest(node) && node[0] === fait
            ? (node[answer + 1] as number)
            : id;
        }),
      ),
    );
    return this.#test(fait, kids);
  }

  #restricted(
    id: number,
    fixed: FixedFaits,
    known: Map<number, number>,
  ): number {
    const node = this.#at(id);
    if (!isTest(node)) return id;
    const done = known.get(id);
    if (done !== undefined) return done;
    const [fait, ...kids] = node;
    const result = fixed.has(fait)
      ? this.#restricted(
          kids[
            branchOf(kids.length, fixed.get(fait), this.#domaines.get(fait))
          ] as number,
          fixed,
          known,
        )
      : this.#test(
          fait,
          kids.map((kid) => this.#restricted(kid, fixed, known)),
        );
    known.set(id, result);
    return result;
  }

  #test(fait: number, kids: readonly number[]): number {
    if (kids.length < 2) {
      throw new Error("Un fait testé mène à ses branches, puis à « rien ».");
    }
    if (kids.every((kid) => kid === kids[0])) return kids[0] as number;
    return this.#intern(`?${fait}:${kids.join(",")}`, () => [fait, ...kids]);
  }

  #at(id: number): GraphNode {
    const node = this.nodes[id];
    if (node === undefined) throw new Error(`Pas de nœud ${id}.`);
    return node;
  }

  #intern(key: string, make: () => GraphNode): number {
    const known = this.#unique.get(key);
    if (known !== undefined) return known;
    this.nodes.push(make());
    this.#unique.set(key, this.nodes.length - 1);
    return this.nodes.length - 1;
  }
}

type Leaf = { readonly value?: RuleValue };
