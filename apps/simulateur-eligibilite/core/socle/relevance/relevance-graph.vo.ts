import {
  DecisionDiagram,
  type DecisionGraphData,
  type FaitValue,
  type RuleValue,
} from "../decision-engine/index.ts";

import type { Reads } from "../questionnaire-engine/index.ts";

export type Fixed = ReadonlyMap<number, FaitValue>;

export type Gate = {
  readonly cible: string;
  readonly values: readonly unknown[];
};

export type Section = {
  readonly reads: Reads;
  readonly gates: readonly Gate[];
};

export class RelevanceGraph {
  static sectionsOf(
    reads: Reads,
    gates: readonly Gate[] = [],
  ): readonly Section[] {
    return [
      { reads: reads.withoutBranches(), gates },
      ...reads.branches.flatMap(({ cible, values, reads: inner }) =>
        RelevanceGraph.sectionsOf(inner, [...gates, { cible, values }]),
      ),
    ];
  }

  readonly faits: readonly string[];
  readonly #data: DecisionGraphData;
  readonly #diagram: DecisionDiagram;
  readonly #gated = new WeakMap<Section, Roots>();

  constructor(data: DecisionGraphData) {
    this.faits = data.faits;
    this.#data = data;
    this.#diagram = DecisionDiagram.of(data);
  }

  restrictedTo(fixed: Fixed): RestrictedGraph {
    return new RestrictedGraph(this, this.#diagram, fixed);
  }

  gated(section: Section): Roots {
    const known = this.#gated.get(section);
    if (known) return known;
    const roots = this.#gate(section);
    this.#gated.set(section, roots);
    return roots;
  }

  rule(cible: string): number {
    const id = this.#data.rules[cible];
    if (id === undefined) {
      throw new Error(`Le graphe ne calcule pas la règle « ${cible} ».`);
    }
    return id;
  }

  #gate({ reads, gates }: Section): Roots {
    const selectors = gates.map(({ cible }) => this.rule(cible));
    const gate = (id: number) =>
      gates.length === 0
        ? id
        : this.#diagram.apply(
            `branche:${JSON.stringify(gates.map(({ values }) => values))}`,
            (...values) => openedBy(gates, values),
            [...selectors, id],
          );
    const inGraph = reads.faits.filter((nom) => this.faits.includes(nom));
    const ids = [
      ...reads.cibles.map((cible) => this.rule(cible)),
      ...inGraph.map((nom) => this.#diagram.fait(this.faits.indexOf(nom))),
    ];
    return {
      ids: ids.map(gate),
      faits: reads.faits.filter((nom) => !inGraph.includes(nom)),
    };
  }
}

type Roots = {
  readonly ids: readonly number[];
  readonly faits: readonly string[];
};

export class RestrictedGraph {
  readonly #graph: RelevanceGraph;
  readonly #diagram: DecisionDiagram;
  readonly #restrict: (id: number) => number;

  constructor(graph: RelevanceGraph, diagram: DecisionDiagram, fixed: Fixed) {
    this.#graph = graph;
    this.#diagram = diagram;
    this.#restrict = diagram.restrictorTo(fixed);
  }

  readonly opens = ({ cible, values }: Gate): boolean => {
    const rule = this.#restrict(this.#graph.rule(cible));
    const reached = this.#diagram.valuesOf(rule);
    return values.some((value) => reached.has(value as RuleValue));
  };

  dependsOn(section: Section): ReadonlySet<string> {
    const { ids, faits } = this.#graph.gated(section);
    const restricted = ids.map(this.#restrict);
    const tested = this.#diagram.testedFaits(...restricted);
    return new Set([
      ...faits,
      ...this.#graph.faits.filter((_nom, rank) => tested.has(rank)),
    ]);
  }
}

function openedBy(gates: readonly Gate[], values: readonly RuleValue[]) {
  const open = gates.every(({ values: opening }, rank) =>
    opening.includes(values[rank]),
  );
  return open ? values[gates.length] : null;
}
