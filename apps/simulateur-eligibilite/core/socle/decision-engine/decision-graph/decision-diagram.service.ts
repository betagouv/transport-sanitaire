import {
  type DecisionGraphData,
  type FaitValue,
  type GraphNode,
  isTest,
  type RuleValue,
} from "./decision-graph.vo.ts";

export type FixedFaits = ReadonlyMap<number, FaitValue>;

export class DecisionDiagram {
  readonly nodes: GraphNode[] = [];
  readonly #unique = new Map<string, number>();
  readonly #memo = new Map<string, number>();

  static of(data: DecisionGraphData): DecisionDiagram {
    const diagram = new DecisionDiagram();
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
    const kids = [this.leaf(true), this.leaf(false), this.leaf(undefined)];
    return this.#test(fait, kids);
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
        : this.#branch(operation, combine, ids, Math.min(...tested));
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
      if (isTest(node)) pending.push(node[1], node[2], node[3]);
    }
  }

  #branch(
    operation: string,
    combine: (...values: RuleValue[]) => RuleValue,
    ids: readonly number[],
    fait: number,
  ): number {
    const kids = [1, 2, 3].map((answer) =>
      this.apply(
        operation,
        combine,
        ids.map((id) => {
          const node = this.#at(id);
          return isTest(node) && node[0] === fait
            ? (node[answer] as number)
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
      ? this.#restricted(kids[answerOf(fixed.get(fait))], fixed, known)
      : this.#test(
          fait,
          kids.map((kid) => this.#restricted(kid, fixed, known)),
        );
    known.set(id, result);
    return result;
  }

  #test(fait: number, [oui, non, rien]: readonly number[]): number {
    if (oui === undefined || non === undefined || rien === undefined) {
      throw new Error("Un fait testé mène à trois nœuds.");
    }
    if (oui === non && non === rien) return oui;
    return this.#intern(`?${fait}:${oui},${non},${rien}`, () => [
      fait,
      oui,
      non,
      rien,
    ]);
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

function answerOf(value: FaitValue): 0 | 1 | 2 {
  if (value === true) return 0;
  return value === false ? 1 : 2;
}
