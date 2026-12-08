// Un affichage de page : une page du modèle, que le simulateur ouvre une fois.
// Ses questions y sont exposées à leur apparition, sous un id qu'il donne : un
// rendu de plus ne change rien. Une question qui disparaît de l'affichage est
// masquée ; si elle revient, elle est réexposée sous le même id.
// Un écran de résultat ouvre aussi un affichage, sans question, où ses boutons
// sont exposés.

import {
  type Boundary,
  PHASES,
  type Phase,
  SCREENS,
} from "../../../../shared/analytics/analytics-event.constants";
import type { AnalyticsEvent } from "../../../../shared/analytics/analytics-event.types";

/** La page que le simulateur ouvre : sa partie, sa place, ses questions. */
export type OpenedPage = {
  readonly id: string;
  /** L'id de la partie du modèle qui la range. */
  readonly part: string;
  /** La première, la dernière des pages qui se posent dans sa partie. */
  readonly first: boolean;
  readonly last: boolean;
  /** Les questions affichées, dans l'ordre. */
  readonly questions: readonly string[];
};

/** Ce qu'un événement dit d'une question de l'affichage. */
export type AboutAQuestion = Pick<
  AnalyticsEvent,
  "screen" | "question_id" | "page_id" | "exposure_id"
>;

/** La partie de la page n'est pas une phase : P0, ou un modèle de test. */
export type NotAPhase = null;

/** Aucune saisie encore sur l'affichage. */
type NoQuestion = null;

/** Ce qu'un nouvel affichage des questions change : celles qui partent, celles qui reviennent. */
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

  /** L'id de la page du modèle. */
  get pageId(): string {
    return this.#page.id;
  }

  /** Les limites de sa phase que la page montre. Hors d'une phase : aucune. */
  get boundaries(): Boundary[] {
    if (!this.phase) return [];
    const { first, last } = this.#page;
    return [
      ...(first ? ["first" as const] : []),
      ...(last ? ["last" as const] : []),
    ];
  }

  /** Les questions de l'affichage, à son ouverture. */
  expose(questions: readonly string[]): readonly string[] {
    for (const question of questions) this.#visible.add(question);
    return questions;
  }

  /**
   * L'affichage ne montre plus que ces questions : celles qui disparaissent,
   * et celles qui reviennent sous le même id.
   */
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

  /** La saisie passe à cette question : vrai si elle en change. */
  interact(question: string): boolean {
    if (this.#interacted === question) return false;
    this.#interacted = question;
    return true;
  }

  /** L'écran de l'affichage, s'il en est un. */
  get place(): Pick<AnalyticsEvent, "screen"> {
    const screen = SCREENS.find((screen) => screen === this.part);
    return screen ? { screen } : {};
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
