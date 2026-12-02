// Un affichage de page : une page du modèle, que le simulateur ouvre une fois.
// Ses questions y sont exposées à leur apparition, sous un id qu'il donne : un
// rendu de plus ne change rien.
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

export class PageView {
  readonly id: string;
  readonly #page: OpenedPage;
  readonly #exposed = new Set<string>();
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

  /** Les questions qui apparaissent : celles qui n'y étaient pas encore. */
  expose(questions: readonly string[]): readonly string[] {
    const appearing = questions.filter(
      (question) => !this.#exposed.has(question),
    );
    for (const question of appearing) this.#exposed.add(question);
    return appearing;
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
