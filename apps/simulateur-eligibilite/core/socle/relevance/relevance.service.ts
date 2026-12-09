import type { DecisionGraphData, FaitValue } from "../decision-engine/index.ts";
import {
  type Page,
  type Question,
  type QuestionRelevance,
  Reads,
  type RelevancePlace,
  type SeenCibles,
  type Validated,
  ValidatedAnswers,
} from "../questionnaire-engine/index.ts";
import { Askability } from "./askability.service.ts";
import {
  type Fixed,
  type Gate,
  RelevanceGraph,
  type Section,
} from "./relevance-graph.vo.ts";

export type RelevanceSources = {
  readonly graph: DecisionGraphData;
  readonly pages: readonly Page[];
  readonly faits: {
    readonly reads: ReadonlyMap<string, Reads>;
    readonly imposed: readonly string[];
    readonly of: (
      validated: ValidatedAnswers,
    ) => Readonly<Record<string, unknown>>;
  };
  readonly shown: Reads;
};

export class Relevance implements QuestionRelevance {
  readonly #graph: RelevanceGraph;
  readonly #order: readonly string[];
  readonly #ranks: ReadonlyMap<Question, number>;
  readonly #lock: number;
  readonly #guards: ReadonlyMap<string, Reads>;
  readonly #kept: ReadonlySet<string>;
  readonly #sections: readonly Section[];
  readonly #reads: ReadonlyMap<string, Reads>;
  readonly #changed = new Map<string, ReadonlySet<string>>();
  readonly #of: RelevanceSources["faits"]["of"];
  readonly #imposed: ReadonlySet<string>;
  readonly #askability: Askability;
  readonly #known = new Map<string, boolean>();

  constructor({ graph, pages, faits, shown }: RelevanceSources) {
    const questions = pages.flatMap((page) =>
      page.questions.map((question) => ({ question, page })),
    );
    this.#graph = new RelevanceGraph(graph);
    this.#order = questions.map(({ question }) => question.id);
    this.#ranks = new Map(
      questions.map(({ question }, rank) => [question, rank]),
    );
    this.#lock = questions.findIndex(({ page }) => page.afterLock);
    this.#guards = guardsByQuestion(questions.map(({ question }) => question));
    this.#kept = new Set(
      questions
        .filter(
          ({ question }) =>
            question.inconsistencyReads || question.isAlwaysAsked,
        )
        .map(({ question }) => question.id),
    );
    this.#sections = sectionsOf(shown, []);
    this.#imposed = new Set(faits.imposed);
    this.#reads = faits.reads;
    this.#askability = new Askability(
      questions.map(({ question }) => question),
      { reads: faits.reads, imposed: this.#imposed },
    );
    this.#of = faits.of;
  }

  matters(question: Question, place: RelevancePlace): boolean {
    const { id } = question;
    const rank = this.#ranks.get(question) ?? this.#order.indexOf(id);
    if (rank < 0) return true;
    const later = this.#order.slice(rank + 1).filter((other) => other !== id);
    const alive = this.#askability.alive(id, later, place);
    const remaining = [id, ...alive, ...place.pending];
    if (this.#lock >= 0 && rank >= this.#lock) {
      return this.#counts(id, remaining, this.#afterLock(place.cibles ?? {}));
    }
    const fixed = this.#fixed(remaining, place.validated);
    const key = [rank, place.pending, alive, [...fixed.values()]].join("|");
    const known = this.#known.get(key);
    if (known !== undefined) return known;
    const matters = this.#counts(id, remaining, this.#beforeLock(fixed));
    this.#known.set(key, matters);
    return matters;
  }

  #counts(id: string, remaining: readonly string[], lens: Lens): boolean {
    const known = new Map<string, boolean>();
    const counts = (question: string): boolean => {
      const cached = known.get(question);
      if (cached !== undefined) return cached;
      known.set(question, false);
      const reaches = (read: Read) =>
        read.questions.includes(question) ||
        [...this.#changes(question)].some((nom) => read.faits.has(nom));
      const result =
        this.#kept.has(question) ||
        reaches(lens.shown) ||
        remaining.some(
          (other) =>
            other !== question && reaches(lens.guard(other)) && counts(other),
        );
      known.set(question, result);
      return result;
    };
    return counts(id);
  }

  #beforeLock(fixed: Fixed): Lens {
    const graph = this.#graph.restrictedTo(fixed);
    const open = this.#sections.filter(({ gates }) => gates.every(graph.opens));
    const shown: Read = {
      questions: open.flatMap(({ reads }) => reads.questions),
      faits: new Set(open.flatMap((section) => [...graph.dependsOn(section)])),
    };
    const guard = (other: string): Read => {
      const reads = this.#guard(other);
      const faits = graph.dependsOn({ reads, gates: [] });
      return { questions: reads.questions, faits };
    };
    return { shown, guard: memoized(guard) };
  }

  #afterLock(cibles: SeenCibles): Lens {
    const opens = ({ cible, values }: Gate) =>
      values.includes(
        (cibles[cible] as { value?: unknown } | undefined)?.value,
      );
    const open = this.#sections.filter(({ gates }) => gates.every(opens));
    const shown: Read = {
      questions: open.flatMap(({ reads }) => reads.questions),
      faits: new Set(),
    };
    const guard = (other: string): Read => {
      const reads = this.#guard(other);
      return { questions: reads.questions, faits: new Set(reads.faits) };
    };
    return { shown, guard: memoized(guard) };
  }

  #changes(id: string): ReadonlySet<string> {
    const cached = this.#changed.get(id);
    if (cached) return cached;
    const changed = new Set<string>();
    for (let grew = true; grew; ) {
      grew = false;
      for (const [nom, lu] of this.#reads) {
        if (this.#imposed.has(nom) || changed.has(nom)) continue;
        if (lu.questions.includes(id) || lu.faits.some((f) => changed.has(f))) {
          changed.add(nom);
          grew = true;
        }
      }
    }
    this.#changed.set(id, changed);
    return changed;
  }

  #guard(id: string): Reads {
    return this.#guards.get(id) ?? Reads.none();
  }

  #fixed(remaining: readonly string[], validated: Validated): Fixed {
    const free = new Set(this.#imposed);
    for (const id of remaining)
      for (const fait of this.#changes(id)) free.add(fait);
    const faits = this.#of(new ValidatedAnswers(validated));
    return new Map(
      this.#graph.faits.flatMap((nom, rank) =>
        free.has(nom) ? [] : [[rank, faitValue(faits[nom])] as const],
      ),
    );
  }
}

type Read = {
  readonly questions: readonly string[];
  readonly faits: ReadonlySet<string>;
};

type Lens = {
  readonly shown: Read;
  readonly guard: (id: string) => Read;
};

function memoized(read: (id: string) => Read): (id: string) => Read {
  const known = new Map<string, Read>();
  return (id) => {
    const cached = known.get(id) ?? read(id);
    known.set(id, cached);
    return cached;
  };
}

function guardsByQuestion(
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

function sectionsOf(reads: Reads, gates: readonly Gate[]): Section[] {
  return [
    { reads: reads.withoutBranches(), gates },
    ...reads.branches.flatMap(({ cible, values, reads: inner }) =>
      sectionsOf(inner, [...gates, { cible, values }]),
    ),
  ];
}

function faitValue(fait: unknown): FaitValue {
  const value = (fait as { value?: unknown } | undefined)?.value;
  return typeof value === "boolean" ? value : undefined;
}
