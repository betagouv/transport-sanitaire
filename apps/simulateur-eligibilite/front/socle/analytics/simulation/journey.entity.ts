import type {
  AnalyticsIntent,
  ClosureReason,
  Phase,
} from "../../../../shared/analytics/analytics-event.constants";
import type {
  AnalyticsEvent,
  EventDetails,
  Provenance,
} from "../../../../shared/analytics/analytics-event.types";
import type { Button, ExposedOn } from "../boutons/button-place.vo";
import {
  ExposedButtons,
  type NotShown,
} from "../boutons/exposed-buttons.entity";
import type { DocumentContent } from "../document/document-version.entity";
import { type OpenedPage, PageView } from "../questionnaire/page-view.entity";
import { PhaseBoundaries } from "../questionnaire/phase-boundaries.entity";
import { Results } from "../resultat/results.entity";
import type { DocumentRequest, ShownResult } from "../resultat/revision.entity";
import { EventSequence, type NothingToRecord } from "./event-sequence.entity";

export type PageValidation = {
  readonly questions: readonly string[];
  readonly nextPart: string | StageEnded;
  readonly changed: boolean;
};

export type StageEnded = null;

type NoView = null;

export type ResultScreen = "R2" | "R3";

export class Journey {
  readonly #events: EventSequence;
  #intentSelected = false;
  #views = 0;
  #view: PageView | NoView = null;
  readonly #entered = new Set<Phase>();
  readonly #completed = new Set<Phase>();
  readonly #boundaries = new PhaseBoundaries();
  readonly #results = new Results();
  readonly #buttons: ExposedButtons;

  constructor(opening: { seeded: boolean; provenance: Provenance }) {
    this.#events = new EventSequence(opening);
    this.#buttons = new ExposedButtons(this.simulationId);
  }

  get simulationId(): string {
    return this.#events.simulationId;
  }

  start(): AnalyticsEvent | NothingToRecord {
    return this.#events.record({ type: "simulation_started", screen: "P0" });
  }

  close(reason: ClosureReason): AnalyticsEvent | NothingToRecord {
    return this.#events.close(reason);
  }

  navigate(): AnalyticsEvent | NothingToRecord {
    const view = this.#view;
    if (!view) return null;
    return this.#events.record({
      type: "navigation_clicked",
      ...view.navigation,
    });
  }

  selectIntent(intent: AnalyticsIntent): AnalyticsEvent | NothingToRecord {
    if (this.#intentSelected) return null;
    this.#intentSelected = true;
    return this.#events.record({
      type: "intent_selected",
      screen: "P0",
      intent,
    });
  }

  openAPage(page: OpenedPage): AnalyticsEvent[] {
    const view = this.#open(page);
    return this.#recordAll([
      ...this.#enter(view),
      ...this.#boundaries.display(view),
      ...this.#expose(view, page.questions),
    ]);
  }

  showQuestions(questions: readonly string[]): AnalyticsEvent[] {
    if (!this.#view) return [];
    return this.#recordAll(this.#refresh(this.#view, questions));
  }

  interact(question: string): AnalyticsEvent[] {
    const view = this.#view;
    if (!view?.interact(question)) return [];
    return this.#recordAll([
      { type: "question_interacted", ...view.about(question) },
    ]);
  }

  validate(validation: PageValidation): AnalyticsEvent[] {
    const view = this.#view;
    if (!view) return [];
    const validated = validation.questions.map((question) => ({
      type: "question_validated" as const,
      ...view.about(question),
    }));
    return this.#recordAll([
      ...validated,
      { type: "page_validated", ...view.place, page_id: view.pageId },
      ...this.#revise(view, validation.changed),
      ...this.#complete(view, validation.nextPart),
    ]);
  }

  displayResult(shown: ShownResult): AnalyticsEvent[] {
    return this.#recordAll(this.#results.display(shown));
  }

  displayDocument(content: DocumentContent): AnalyticsEvent[] {
    return this.#recordAll(this.#results.displayDocument(content));
  }

  failADocument(): AnalyticsEvent[] {
    return this.#recordAll(this.#results.failADocument());
  }

  openAResultScreen(screen: ResultScreen): void {
    this.#open({
      id: screen,
      part: screen,
      first: false,
      last: false,
      questions: [],
    });
  }

  exposeButtons(buttons: readonly Button[]): AnalyticsEvent[] {
    const on = this.#shownOn(buttons);
    return on ? this.#recordAll(this.#buttons.expose(buttons, on)) : [];
  }

  withdrawButtons(screen: ResultScreen): void {
    this.#buttons.withdraw(screen);
  }

  click(button: Button): AnalyticsEvent[] {
    return this.#recordAll(
      this.#buttons.click(button, this.#shownOn([button])),
    );
  }

  requestDocument(request: DocumentRequest): AnalyticsEvent[] {
    const gesture = `document_${request}_requested` as const;
    return this.#recordAll(this.#results.handleTheDocument(gesture));
  }

  deliverDocument(): AnalyticsEvent[] {
    const gesture = "document_download_succeeded";
    return this.#recordAll(this.#results.handleTheDocument(gesture));
  }

  #open(page: OpenedPage): PageView {
    this.#buttons.withdraw();
    this.#views += 1;
    this.#view = new PageView(`${this.simulationId}:v${this.#views}`, page);
    return this.#view;
  }

  #enter(view: PageView): EventDetails[] {
    const { phase } = view;
    if (!phase || this.#entered.has(phase)) return [];
    this.#entered.add(phase);
    const revision = phase === "P3" ? this.#results.current : null;
    return [
      {
        type: "phase_entered",
        screen: phase,
        ...(revision && { revision: revision.id }),
      },
    ];
  }

  #revise(view: PageView, changed: boolean): EventDetails[] {
    const { phase } = view;
    if (!changed || !phase) return [];
    if (phase === "P3") return this.#results.invalidateTheDocument();
    return this.#results.invalidate(phase);
  }

  #expose(view: PageView, questions: readonly string[]): EventDetails[] {
    return view.expose(questions).map((question) => ({
      type: "question_exposed",
      ...view.about(question),
    }));
  }

  #refresh(view: PageView, questions: readonly string[]): EventDetails[] {
    const { hidden, exposed } = view.showOnly(questions);
    return [
      ...hidden.map((question) => ({
        type: "question_hidden" as const,
        ...view.about(question),
      })),
      ...exposed.map((question) => ({
        type: "question_exposed" as const,
        ...view.about(question),
      })),
    ];
  }

  #complete(view: PageView, nextPart: string | StageEnded): EventDetails[] {
    const { phase } = view;
    if (!phase || nextPart === view.part || this.#completed.has(phase))
      return [];
    this.#completed.add(phase);
    return [{ type: "phase_completed", screen: phase }];
  }

  #shownOn(buttons: readonly Button[]): ExposedOn | NotShown {
    const view = this.#view;
    const shown = view && this.#results.shownOn(view.place.screen, buttons);
    return view && shown ? { ...view.place, view: view.id, ...shown } : null;
  }

  #recordAll(details: EventDetails[]): AnalyticsEvent[] {
    return this.#events.recordAll(details);
  }
}
