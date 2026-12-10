import {
  type Boundary,
  PHASES,
  type Phase,
  SCREENS,
} from "../../../../shared/analytics/analytics-event.constants";
import type { AnalyticsEvent } from "../../../../shared/analytics/analytics-event.types";

export type OpenedPage = {
  readonly id: string;
  readonly part: string;
  readonly first: boolean;
  readonly last: boolean;
  readonly questions: readonly string[];
};

export type AboutAQuestion = Pick<
  AnalyticsEvent,
  "screen" | "question_id" | "page_id" | "exposure_id"
>;

export type NotAPhase = null;

type NoQuestion = null;

type QuestionChanges = {
  readonly hidden: readonly string[];
  readonly exposed: readonly string[];
};

export class PageView {
  readonly id: string;
  readonly #page: OpenedPage;
  readonly #visible = new Set<string>();
  #interacted: string | NoQuestion = null;

  constructor(id: string, page: OpenedPage) {
    this.id = id;
    this.#page = page;
  }

  get part(): string {
    return this.#page.part;
  }

  get phase(): Phase | NotAPhase {
    return PHASES.find((phase) => phase === this.#page.part) ?? null;
  }

  get pageId(): string {
    return this.#page.id;
  }

  get boundaries(): Boundary[] {
    if (!this.phase) return [];
    const { first, last } = this.#page;
    return [
      ...(first ? ["first" as const] : []),
      ...(last ? ["last" as const] : []),
    ];
  }

  expose(questions: readonly string[]): readonly string[] {
    for (const question of questions) this.#visible.add(question);
    return questions;
  }

  showOnly(questions: readonly string[]): QuestionChanges {
    const shown = new Set(questions);
    const hidden = [...this.#visible].filter(
      (question) => !shown.has(question),
    );
    const exposed = questions.filter(
      (question) => !this.#visible.has(question),
    );
    this.#visible.clear();
    for (const question of questions) this.#visible.add(question);
    return { hidden, exposed };
  }

  interact(question: string): boolean {
    if (this.#interacted === question) return false;
    this.#interacted = question;
    return true;
  }

  get place(): Pick<AnalyticsEvent, "screen"> {
    const screen = SCREENS.find((screen) => screen === this.part);
    return screen ? { screen } : {};
  }

  get navigation(): Pick<AnalyticsEvent, "screen" | "page_id"> {
    const { screen } = this.place;
    if (screen === "R2" || screen === "R3") return { screen };
    return { ...this.place, page_id: this.pageId };
  }

  about(question: string): AboutAQuestion {
    return {
      ...this.place,
      question_id: question,
      page_id: this.pageId,
      exposure_id: `${this.id}:${question}`,
    };
  }
}
