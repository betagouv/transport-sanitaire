import type { MissingFact, NotApplicable } from "../absences.types.ts";

export type RuleValue = boolean | number | string | NotApplicable | MissingFact;

export type FaitValue = boolean | MissingFact;

type Leaf = { readonly value?: Exclude<RuleValue, MissingFact> };

type Test = readonly [fait: number, oui: number, non: number, rien: number];

export type GraphNode = Leaf | Test;

export type DecisionGraphData = {
  readonly faits: readonly string[];
  readonly rules: Readonly<Record<string, number>>;
  readonly nodes: readonly GraphNode[];
};

export class DecisionGraph {
  readonly #data: DecisionGraphData;

  constructor(data: DecisionGraphData) {
    this.#data = data;
  }

  valueOf(rule: string, faits: Readonly<Record<string, FaitValue>>): RuleValue {
    let node = this.#node(this.#start(rule));
    while (isTest(node)) {
      const [fait, oui, non, rien] = node;
      const value = faits[this.#data.faits[fait] ?? ""];
      node = this.#node(value === true ? oui : value === false ? non : rien);
    }
    return node.value;
  }

  faitsTestedBy(rule: string): readonly string[] {
    const tested = new Set<number>();
    const seen = new Set<number>();
    const pending = [this.#start(rule)];
    for (let id = pending.pop(); id !== undefined; id = pending.pop()) {
      const node = this.#node(id);
      if (seen.has(id) || !isTest(node)) continue;
      seen.add(id);
      tested.add(node[0]);
      pending.push(node[1], node[2], node[3]);
    }
    return this.#data.faits.filter((_, fait) => tested.has(fait));
  }

  #start(rule: string): number {
    const start = this.#data.rules[rule];
    if (start === undefined) {
      throw new Error(`Le graphe ne calcule pas la règle « ${rule} ».`);
    }
    return start;
  }

  #node(id: number): GraphNode {
    const node = this.#data.nodes[id];
    if (node === undefined) throw new Error(`Le graphe n'a pas de nœud ${id}.`);
    return node;
  }
}

export function isTest(node: GraphNode): node is Test {
  return Array.isArray(node);
}
