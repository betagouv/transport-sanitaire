import type {
  AnsweredQuestionnaire,
  Page,
} from "../questionnaire-engine/index.ts";

type NoPage = undefined;

export class StagePages {
  static of(
    reading: AnsweredQuestionnaire,
    within?: readonly Page[],
  ): StagePages {
    const asked = reading.askedPages();
    const list = within ? asked.filter((page) => within.includes(page)) : asked;
    return new StagePages(list, reading);
  }

  readonly list: readonly Page[];
  readonly #reading: AnsweredQuestionnaire;

  private constructor(list: readonly Page[], reading: AnsweredQuestionnaire) {
    this.list = list;
    this.#reading = reading;
  }

  isPending(page: Page): boolean {
    const { answers } = this.#reading;
    return this.#reading
      .questionsOn(page)
      .some((asked) => !asked.isAnsweredBy(answers.question(asked.id).value));
  }

  firstPending(): Page | NoPage {
    return this.list.find((page) => this.isPending(page));
  }

  current(): Page | NoPage {
    return this.firstPending() ?? this.list.at(-1);
  }

  includes(page: Page): boolean {
    return this.list.includes(page);
  }

  before(page: Page): Page | NoPage {
    const index = this.list.indexOf(page);
    return index > 0 ? this.list[index - 1] : undefined;
  }

  asking(question: string, page: Page): Page | NoPage {
    const before = this.list.slice(0, Math.max(this.list.indexOf(page), 0));
    return before.find((earlier) =>
      this.#reading.questionsOn(earlier).some(({ id }) => id === question),
    );
  }

  reachableUpToFirstPending(): readonly Page[] {
    const first = this.list.findIndex((page) => this.isPending(page));
    return first === -1 ? this.list : this.list.slice(0, first + 1);
  }
}
