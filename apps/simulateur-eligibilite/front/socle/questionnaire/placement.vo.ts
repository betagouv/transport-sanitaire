import type {
  Answers,
  AskedQuestion,
  ShownUnder,
} from "../../../core/socle/questionnaire-engine";

type InPlace = undefined;

export class Placement {
  static none(): Placement {
    return new Placement([], new Map(), []);
  }

  readonly #questions: readonly AskedQuestion[];
  readonly #effective: ReadonlyMap<string, readonly ShownUnder[]>;
  readonly #selected: readonly ShownUnder[];

  private constructor(
    questions: readonly AskedQuestion[],
    effective: ReadonlyMap<string, readonly ShownUnder[]>,
    selected: readonly ShownUnder[],
  ) {
    this.#questions = questions;
    this.#effective = effective;
    this.#selected = selected;
    Object.freeze(this);
  }

  after(questions: readonly AskedQuestion[], draft: Answers): Placement {
    const selected = this.#selectedAfter(questions, draft);
    const rank = (place: ShownUnder) => selected.findIndex(same(place));
    const shown = questions.map(({ id }) => id);
    const effective = questions.map((question) => {
      const now = question.under.filter(
        (place) => shown.includes(place.question) && isSelected(place, draft),
      );
      const before = this.#effective.get(question.id) ?? [];
      const kept = before.filter((place) => now.some(same(place)));
      const added = now
        .filter((place) => !kept.some(same(place)))
        .sort((a, b) => rank(a) - rank(b));
      return [question.id, [...kept, ...added]] as const;
    });
    return new Placement(questions, new Map(effective), selected);
  }

  inPlace(): readonly AskedQuestion[] {
    return this.#questions.filter((question) => !this.#placeOf(question));
  }

  under(parent: string, possibleAnswer?: string): readonly AskedQuestion[] {
    const here = same({ question: parent, possibleAnswer });
    return this.#questions.filter((question) => {
      const place = this.#placeOf(question);
      return place !== undefined && here(place);
    });
  }

  underAnyAnswerOf(parent: string): readonly AskedQuestion[] {
    return this.#questions.filter(
      (question) => this.#placeOf(question)?.question === parent,
    );
  }

  get nested(): readonly AskedQuestion[] {
    return this.#questions.filter((question) => this.#placeOf(question));
  }

  equals(other: Placement): boolean {
    return other.#key() === this.#key();
  }

  #placeOf({ id }: AskedQuestion): ShownUnder | InPlace {
    return this.#effective.get(id)?.[0];
  }

  #key(): string {
    return JSON.stringify([[...this.#effective], this.#selected]);
  }

  #selectedAfter(
    questions: readonly AskedQuestion[],
    draft: Answers,
  ): readonly ShownUnder[] {
    const now = questions.flatMap(({ id }) => selectedAnswersOf(id, draft));
    const kept = this.#selected.filter((answer) => now.some(same(answer)));
    const added = now.filter((answer) => !kept.some(same(answer)));
    return [...kept, ...added];
  }
}

function same(place: ShownUnder): (other: ShownUnder) => boolean {
  return (other) =>
    other.question === place.question &&
    other.possibleAnswer === place.possibleAnswer;
}

function selectedAnswersOf(question: string, draft: Answers): ShownUnder[] {
  const answer = draft[question];
  if (answer === true) return [{ question }];
  if (typeof answer === "string") return [{ question, possibleAnswer: answer }];
  if (!Array.isArray(answer)) return [];
  return answer
    .filter((value): value is string => typeof value === "string")
    .map((possibleAnswer) => ({ question, possibleAnswer }));
}

function isSelected(place: ShownUnder, draft: Answers): boolean {
  const answer = draft[place.question];
  if (place.possibleAnswer === undefined) return answer === true;
  return Array.isArray(answer)
    ? answer.includes(place.possibleAnswer)
    : answer === place.possibleAnswer;
}
