import type { DecisionGraphData, FaitValue } from "../decision-engine/index.ts";
import {
  type Page,
  type Question,
  type QuestionRelevance,
  type Reads,
  type RelevancePlace,
  type SeenCibles,
  type Validated,
  ValidatedAnswers,
} from "../questionnaire-engine/index.ts";
import { Askability } from "./askability.service.ts";
import { ChangedFacts } from "./changed-facts.service.ts";
import { QuestionGuards } from "./question-guards.service.ts";
import { type Fixed, type Gate, RelevanceGraph } from "./relevance-graph.vo.ts";
import { RelevanceLens } from "./relevance-lens.vo.ts";
import type { RelevanceRead } from "./relevance-read.types.ts";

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
  readonly #guards: QuestionGuards;
  readonly #kept: ReadonlySet<string>;
  readonly #sections: ReturnType<typeof RelevanceGraph.sectionsOf>;
  readonly #changed: ChangedFacts;
  readonly #of: RelevanceSources["faits"]["of"];
  readonly #imposed: ReadonlySet<string>;
  readonly #askability: Askability;
  readonly #known = new Map<string, boolean>();
  readonly #knownOptions = new Map<string, boolean>();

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
    this.#guards = QuestionGuards.of(questions.map(({ question }) => question));
    this.#kept = new Set(
      questions
        .filter(
          ({ question }) =>
            question.isAlwaysAsked ||
            (!question.filtersOptions && question.inconsistencyReads),
        )
        .map(({ question }) => question.id),
    );
    this.#sections = RelevanceGraph.sectionsOf(shown);
    this.#imposed = new Set(faits.imposed);
    this.#askability = new Askability(
      questions.map(({ question }) => question),
      { reads: faits.reads, imposed: this.#imposed },
    );
    this.#changed = new ChangedFacts(faits.reads, this.#imposed);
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

  optionMatters(
    question: Question,
    possibleAnswer: string,
    place: RelevancePlace,
  ): boolean {
    const { id } = question;
    const rank = this.#ranks.get(question) ?? this.#order.indexOf(id);
    if (rank < 0) return true;
    const remaining = this.#remainingAt(id, rank, place);
    if (this.#lock >= 0 && rank >= this.#lock)
      return this.#countsOption(
        id,
        possibleAnswer,
        remaining,
        this.#afterLock(place.cibles ?? {}),
      );
    const fixed = this.#fixed(remaining, place.validated);
    return this.#cachedOption(id, possibleAnswer, place, remaining, fixed);
  }

  #remainingAt(
    id: string,
    rank: number,
    place: RelevancePlace,
  ): readonly string[] {
    const later = this.#order.slice(rank + 1).filter((other) => other !== id);
    const alive = this.#askability.alive(id, later, place);
    return [id, ...alive, ...place.pending];
  }

  #cachedOption(
    id: string,
    possibleAnswer: string,
    place: RelevancePlace,
    remaining: readonly string[],
    fixed: Fixed,
  ): boolean {
    const key = [
      "option",
      id,
      possibleAnswer,
      place.pending,
      remaining,
      [...fixed.values()],
    ].join("|");
    const known = this.#knownOptions.get(key);
    if (known !== undefined) return known;
    const matters = this.#countsOption(
      id,
      possibleAnswer,
      remaining,
      this.#beforeLock(fixed),
    );
    this.#knownOptions.set(key, matters);
    return matters;
  }

  #counts(
    id: string,
    remaining: readonly string[],
    lens: RelevanceLens,
  ): boolean {
    return this.#countsOf(remaining, lens)(id);
  }

  #countsOption(
    id: string,
    possibleAnswer: string,
    remaining: readonly string[],
    lens: RelevanceLens,
  ): boolean {
    const counts = this.#countsOf(remaining, lens);
    const changed = this.#changed.ofOption(id, possibleAnswer);
    const reaches = (read: RelevanceRead) =>
      ChangedFacts.reaches(read, id, possibleAnswer) ||
      [...changed].some((nom) => read.faits.has(nom));
    return (
      reaches(lens.shown) ||
      remaining.some(
        (other) => other !== id && reaches(lens.guard(other)) && counts(other),
      )
    );
  }

  #countsOf(
    remaining: readonly string[],
    lens: RelevanceLens,
  ): (question: string) => boolean {
    const known = new Map<string, boolean>();
    const counts = (question: string): boolean => {
      const cached = known.get(question);
      if (cached !== undefined) return cached;
      known.set(question, false);
      const reaches = (read: RelevanceRead) =>
        read.questions.includes(question) ||
        [...this.#changed.ofQuestion(question)].some((nom) =>
          read.faits.has(nom),
        );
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
    return counts;
  }

  #beforeLock(fixed: Fixed): RelevanceLens {
    const graph = this.#graph.restrictedTo(fixed);
    const open = this.#sections.filter(({ gates }) => gates.every(graph.opens));
    const shown: RelevanceRead = {
      questions: open.flatMap(({ reads }) => reads.questions),
      wholeQuestions: open.flatMap(({ reads }) => reads.wholeQuestions),
      options: open.flatMap(({ reads }) => reads.options),
      faits: new Set(open.flatMap((section) => [...graph.dependsOn(section)])),
    };
    const guard = (other: string): RelevanceRead => {
      const reads = this.#guard(other);
      const faits = graph.dependsOn({ reads, gates: [] });
      return {
        questions: reads.questions,
        wholeQuestions: reads.wholeQuestions,
        options: reads.options,
        faits,
      };
    };
    return new RelevanceLens(shown, guard);
  }

  #afterLock(cibles: SeenCibles): RelevanceLens {
    const opens = ({ cible, values }: Gate) =>
      values.includes(
        (cibles[cible] as { value?: unknown } | undefined)?.value,
      );
    const open = this.#sections.filter(({ gates }) => gates.every(opens));
    const shown: RelevanceRead = {
      questions: open.flatMap(({ reads }) => reads.questions),
      wholeQuestions: open.flatMap(({ reads }) => reads.wholeQuestions),
      options: open.flatMap(({ reads }) => reads.options),
      faits: new Set(),
    };
    const guard = (other: string): RelevanceRead => {
      const reads = this.#guard(other);
      return {
        questions: reads.questions,
        wholeQuestions: reads.wholeQuestions,
        options: reads.options,
        faits: new Set(reads.faits),
      };
    };
    return new RelevanceLens(shown, guard);
  }

  #guard(id: string): Reads {
    return this.#guards.of(id);
  }

  #fixed(remaining: readonly string[], validated: Validated): Fixed {
    const free = new Set(this.#imposed);
    for (const id of remaining)
      for (const fait of this.#changed.ofQuestion(id)) free.add(fait);
    const faits = this.#of(new ValidatedAnswers(validated));
    return new Map(
      this.#graph.faits.flatMap((nom, rank) =>
        free.has(nom) ? [] : [[rank, faitValue(faits[nom])] as const],
      ),
    );
  }
}

function faitValue(fait: unknown): FaitValue {
  const value = (fait as { value?: unknown } | undefined)?.value;
  return typeof value === "boolean" || typeof value === "string"
    ? value
    : undefined;
}
