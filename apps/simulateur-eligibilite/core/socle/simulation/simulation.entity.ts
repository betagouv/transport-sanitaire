import type { SimulationModel } from "../model.types.ts";
import {
  type Answer,
  type AnsweredQuestionnaire,
  type Answers,
  type AskedQuestion,
  OpenActions,
  type Page,
  Questionnaire,
  type ValidatedAnswers,
} from "../questionnaire-engine/index.ts";
import { AnswerCorrection } from "./answer-correction.vo.ts";
import { JourneyPosition, type Refused } from "./journey-position.vo.ts";
import { PageOpening } from "./page-opening.vo.ts";
import { PagePlaceInPart } from "./page-place-in-part.vo.ts";
import { PageRefusal } from "./page-refusal.error.ts";
import { PreconisationService } from "./preconisation.service.ts";
import type { Preconisation } from "./preconisation.vo.ts";
import { QuestionnaireReadingService } from "./questionnaire-reading.service.ts";
import { ResultContext } from "./result-context.vo.ts";
import { type Lock, SimulationStage } from "./simulation-stage.vo.ts";
import { StagePages } from "./stage-pages.vo.ts";
import { TextEdits } from "./text-edits.vo.ts";

export class Simulation {
  static start(core: SimulationModel): Simulation {
    return Simulation.#at(core, SimulationStage.questionnaire(), {});
  }

  static resume(core: SimulationModel, answers: Answers, on = new Date()) {
    const preconisation = new PreconisationService(core);
    const reading = new QuestionnaireReadingService(core, preconisation);
    return Simulation.#at(core, reading.whereAnswersLead(answers, on), answers);
  }

  static afterLock(core: SimulationModel, lock: Lock): Simulation {
    const complement = SimulationStage.complement(lock);
    return Simulation.#at(core, complement, lock.answers);
  }

  readonly #answers: Answers;
  readonly #visible: Answers;
  readonly #actions: Answers;
  readonly stage: SimulationStage;
  readonly edits: TextEdits;
  readonly #core: SimulationModel;
  readonly #readingService: QuestionnaireReadingService;
  readonly #preconisationService: PreconisationService;
  readonly #reading: AnsweredQuestionnaire;
  readonly #opening: PageOpening | undefined;
  #preconisation?: Preconisation;

  private constructor(
    core: SimulationModel,
    stage: SimulationStage,
    answers: Answers,
    opening?: PageOpening,
    reading?: AnsweredQuestionnaire,
    edits = TextEdits.none(),
  ) {
    const preconisation = new PreconisationService(core);
    this.#core = core;
    this.#preconisationService = preconisation;
    this.#readingService = new QuestionnaireReadingService(core, preconisation);
    this.stage = stage;
    this.#answers = answers;
    this.#visible = OpenActions.without(answers);
    this.#actions = OpenActions.only(answers);
    this.#reading = reading ?? this.#readingService.at(stage, answers);
    this.#opening = opening;
    this.edits = edits;
  }

  get answers(): Answers {
    return this.#visible;
  }

  get openedActions(): Answers {
    return this.#actions;
  }

  get page(): Page {
    if (!this.#opening) throw new Error("Cette étape ne pose aucune page.");
    return this.#opening.page;
  }

  pages(): readonly Page[] {
    return this.#stagePages().list;
  }

  questionsOn(page: Page, draft?: Answers): readonly AskedQuestion[] {
    const shown = draft ? this.#reading.withDraft(page, draft) : this.#reading;
    return shown.questionsOn(page);
  }

  settledDraft(draft: Answers): Answers {
    return this.#reading.settle(this.page, draft);
  }

  answerOnPage(draft: Answers, id: string, answer?: Answer): Answers {
    return this.#reading.answerOn(this.page, draft, id, answer);
  }

  get placeInPart(): PagePlaceInPart {
    return PagePlaceInPart.of(this.#core, this.pages(), this.page);
  }

  isComplete(): boolean {
    return this.#reading.isComplete();
  }

  hasPrevious(): boolean {
    return this.#stagePages().before(this.page) !== undefined;
  }

  get correcting(): boolean {
    return this.#opening?.correction !== undefined;
  }

  get restoredDraft(): Answers {
    return this.#opening?.draft ?? {};
  }

  get position(): JourneyPosition {
    return JourneyPosition.of(
      this.stage,
      this.#reading.askedPages(),
      this.pages(),
      this.#opening?.page,
      this.#opening?.correction?.returnTo,
    );
  }

  get validated(): ValidatedAnswers {
    return this.#reading.validated;
  }

  get preconisation(): Preconisation {
    if (this.stage.isLocked()) return this.stage.locked.preconisation;
    this.#preconisation ??= this.#preconisationService.of(this.#reading);
    return this.#preconisation;
  }

  resultContext(on: Date): ResultContext {
    const { faits, cibles } = this.preconisation;
    return new ResultContext({ validated: this.validated, faits, cibles, on });
  }

  trace() {
    return {
      pages: this.#reading.askedPages(),
      answers: this.answers,
      validated: this.#reading.validated.toJSON(),
      ...this.preconisation,
    };
  }

  validate(draft: Answers, on = new Date()): Simulation {
    PageRefusal.unlessAnswered(this.#reading, this.page, draft);
    return this.#advance(draft, on);
  }

  endsWith(draft: Answers): boolean {
    return this.#advance(draft, new Date()).stage.name !== this.stage.name;
  }

  back(): Simulation {
    const previous = this.#stagePages().before(this.page);
    if (!previous) return this;
    return this.#on(this.stage, new PageOpening(previous));
  }

  revisit(question: string, draft: Answers): Simulation | Refused {
    if (this.stage.name !== "questionnaire") return undefined;
    if (!this.validated.question(question).isValidated()) return undefined;
    const target = this.#stagePages().asking(question, this.page);
    if (!target) return undefined;
    const correction =
      this.#opening?.correction ??
      new AnswerCorrection(this.page, draft, this.position.step);
    return this.#on(this.stage, new PageOpening(target, correction));
  }

  moveTo(position: JourneyPosition): Simulation | Refused {
    if (this.stage.isLocked()) return undefined;
    const kept = this.#opening?.keptDraft();
    const opening = position.openingIn(this.#stagePages(), kept);
    if (!opening) return undefined;
    return this.#on(SimulationStage.questionnaire(), opening);
  }

  openQuestionnairePage(id: string, draft: Answers = {}): Simulation | Refused {
    if (this.stage.isLocked()) return undefined;
    const page = this.#stagePages()
      .reachableUpToFirstPending()
      .find((candidate) => candidate.id === id);
    if (!page) return undefined;
    const pageDraft = Object.fromEntries(
      Object.entries(draft).filter(
        ([id]) =>
          page.questions.some((question) => question.id === id) ||
          OpenActions.belongsToPage(id, page),
      ),
    );
    const restored = this.#reading.restore(page, pageDraft);
    return this.#on(
      SimulationStage.questionnaire(),
      new PageOpening(page, undefined, restored),
    );
  }

  reopen(): Simulation {
    const page = this.#opening?.page;
    return this.#on(this.stage.previous(), page && new PageOpening(page));
  }

  withEdits(edits: TextEdits): Simulation {
    return this.#on(this.stage, this.#opening, edits);
  }

  lock(): Simulation {
    const lock = this.#preconisationService.lock(this.#reading);
    return Simulation.afterLock(this.#core, lock);
  }

  static #at(core: SimulationModel, stage: SimulationStage, answers: Answers) {
    const blank = new Simulation(core, stage, answers);
    const page = blank.#stagePages().current();
    return blank.#on(stage, page && new PageOpening(page));
  }

  #stagePages(): StagePages {
    const { complement } = this.#core;
    const within = this.stage.isLocked() ? complement.pages : undefined;
    return StagePages.of(this.#reading, within);
  }

  #advance(draft: Answers, on: Date): Simulation {
    const answers = this.#reading.commit(this.page, draft);
    const reading = this.#readingService.at(this.stage, answers);
    const declared = Questionnaire.pagesOf(this.#core.questionnaire);
    const opening = this.#opening?.next(reading, declared);
    const stage = opening ? this.stage : this.stage.next(on);
    const opened = opening ?? new PageOpening(this.page);
    const core = this.#core;
    return new Simulation(core, stage, answers, opened, reading, this.edits);
  }

  #on(
    stage: SimulationStage,
    opening: PageOpening | undefined,
    edits = this.edits,
  ): Simulation {
    const [core, reading] = [this.#core, this.#reading];
    return new Simulation(core, stage, this.#answers, opening, reading, edits);
  }
}
