import type { FaitValue } from "../decision-engine/index.ts";
import { type Question, Reads } from "../questionnaire-engine/index.ts";
import type { Gate, Section } from "./relevance-graph.vo.ts";

export type Read = {
  readonly questions: readonly string[];
  readonly wholeQuestions: readonly string[];
  readonly options: Reads["options"];
  readonly faits: ReadonlySet<string>;
};

export type Lens = {
  readonly shown: Read;
  readonly guard: (id: string) => Read;
};

export function memoized(read: (id: string) => Read): (id: string) => Read {
  const known = new Map<string, Read>();
  return (id) => {
    const cached = known.get(id) ?? read(id);
    known.set(id, cached);
    return cached;
  };
}

export function guardsByQuestion(
  questions: readonly Question[],
): ReadonlyMap<string, Reads> {
  const guards = new Map<string, Reads>();
  for (const question of questions) {
    const reads = Reads.union(
      guards.get(question.id) ?? Reads.none(),
      question.guardReads,
      question.inconsistencyReads ?? Reads.none(),
      question.requirementReads ?? Reads.none(),
    );
    guards.set(question.id, reads.flattened());
  }
  return guards;
}

export function sectionsOf(reads: Reads, gates: readonly Gate[]): Section[] {
  return [
    { reads: reads.withoutBranches(), gates },
    ...reads.branches.flatMap(({ cible, values, reads: inner }) =>
      sectionsOf(inner, [...gates, { cible, values }]),
    ),
  ];
}

export function faitValue(fait: unknown): FaitValue {
  const value = (fait as { value?: unknown } | undefined)?.value;
  return typeof value === "boolean" ? value : undefined;
}
