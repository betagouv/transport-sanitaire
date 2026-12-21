import type {
  Answer,
  Answers,
  AskedQuestion,
  Page,
  Unanswered,
  Validated,
} from "../../../core/socle/questionnaire-engine";

import type { Simulation } from "../../../core/socle/simulation";
import {
  type QuestionnaireTracking,
  useQuestionnaireTracking,
} from "../analytics";
import { type AutoAdvance, useAutoAdvance } from "./advance-alone.hook";
import { AdvanceAloneService } from "./advance-alone.service";
import type { Closing, ClosingOf, NoClosing } from "./closing.types";
import { CountATextService, type CounterOf } from "./count-a-text.service";
import { DraftAnAnswerService } from "./draft-an-answer.service";
import { type Move, useOpenedPage } from "./opened-page.hook";
import { usePlacement } from "./placement.hook";
import type { Placement } from "./placement.vo";
import type { RememberedPlacements } from "./remembered-placements.entity";
import {
  RevisitAnAnswerService,
  type RevisitLink,
} from "./revisit-an-answer.service";

export type QuestionnaireOptions = {
  simulation: Simulation;
  onChange: (simulation: Simulation) => void;
  counted: boolean;
  closingOf?: ClosingOf;
  counterOf?: CounterOf;
  placements: RememberedPlacements;
};

type View = {
  page: Page;
  pages: readonly Page[];
  questions: readonly AskedQuestion[];
  draft: Answers;
  answers: Answers;
  validated: Validated;
  hasPrevious: boolean;
  hasPendingQuestions: boolean;
  hasInconsistencies: boolean;
  offersRestart: boolean;
  isLast: boolean;
  focus: string | undefined;
};

type Actions = {
  answer: (id: string, answer: Answer | Unanswered) => void;
  reveal: (question: AskedQuestion, action: string, open: boolean) => void;
  next: () => void;
  back: () => void;
  revisit: (question: string) => void;
};

export type QuestionnaireScreen = View &
  Actions & {
    autoAdvances: boolean;
    showsInconsistencies: boolean;
    closing: Closing | NoClosing;
    revisitsOf: (question: AskedQuestion) => readonly RevisitLink[];
    placement: Placement;
  };

export function useQuestionnaire({
  simulation,
  onChange,
  counted,
  closingOf,
  counterOf,
  placements,
}: QuestionnaireOptions): QuestionnaireScreen {
  const { draft, setDraft, focus, move, checked, check } = useOpenedPage(
    simulation,
    onChange,
  );
  const view = read(simulation, draft, focus, new CountATextService(counterOf));
  const tracking = useQuestionnaireTracking({
    simulation,
    questions: [...new Set(view.questions.map(({ trackedAs }) => trackedAs))],
    counted,
    resumed: Object.keys(simulation.answers).length > 0,
  });
  const placed = usePlacement(view, draft, placements);
  const closes = view.isLast && !view.hasInconsistencies;
  const closing = closes ? closingOf?.(draft) : undefined;
  const page = { simulation, view, tracking, setDraft, move, check, closing };
  const handlers = withRemembered(actions(page), placed.remember);
  const autoAdvance = useAdvanceAlone(page, handlers.next);
  return {
    ...view,
    ...withRestart(handlers, autoAdvance),
    closing,
    showsInconsistencies: checked || autoAdvance.autoAdvances,
    revisitsOf: revisitsOn(simulation, draft),
    placement: placed.placement,
  };
}

function useAdvanceAlone(
  { simulation, view, closing }: Context,
  next: () => void,
) {
  return useAutoAdvance(
    view.page.id,
    new AdvanceAloneService(view.questions).isSingleChoicePage() &&
      !simulation.correcting &&
      !closing,
    view.hasPendingQuestions || view.hasInconsistencies,
    next,
  );
}

function revisitsOn(simulation: Simulation, draft: Answers) {
  const revisits = new RevisitAnAnswerService(simulation);
  return (question: AskedQuestion) => revisits.linksOf(question, draft);
}

type Context = {
  simulation: Simulation;
  view: View;
  tracking: QuestionnaireTracking;
  setDraft: (draft: Answers) => void;
  move: Move;
  check: () => void;
  closing: Closing | NoClosing;
};

function read(
  simulation: Simulation,
  draft: Answers,
  focus: string | undefined,
  counting: CountATextService,
): View {
  const { page } = simulation;
  const questions = simulation.questionsOn(page, draft);
  const hasPendingQuestions = questions.some((question) => {
    const answer = draft[question.id];
    const counter = counting.of(question.id, answer);
    return (
      !question.isFilledBy(answer) ||
      counter.pending ||
      counter.errors.length > 0
    );
  });
  const hasInconsistencies = questions.some(
    (question) => !question.isAnsweredBy(draft[question.id]),
  );
  return {
    page,
    pages: simulation.pages(),
    questions,
    draft,
    answers: simulation.answers,
    validated: simulation.validated.toJSON(),
    hasPrevious: simulation.hasPrevious(),
    hasPendingQuestions,
    hasInconsistencies: !hasPendingQuestions && hasInconsistencies,
    offersRestart: questions.some((question) =>
      question.offersRestartOn(draft[question.id]),
    ),
    isLast: !hasPendingQuestions && simulation.endsWith(draft),
    focus,
  };
}

function goNext({
  simulation,
  view,
  tracking,
  setDraft,
  move,
  check,
  closing,
}: Context): void {
  if (view.hasPendingQuestions || closing?.blocked) return;
  if (view.hasInconsistencies) {
    check();
    return;
  }
  const settled = simulation.settledDraft(view.draft);
  if (settled !== view.draft) setDraft(settled);
  const pending = simulation
    .questionsOn(view.page, settled)
    .some((question) => !question.isFilledBy(settled[question.id]));
  if (pending) {
    check();
    return;
  }
  const validated = simulation.validate(settled);
  const next = closing ? closing.commit(validated) : validated;
  if (next.stage.name !== simulation.stage.name) {
    tracking.questionnaireCompleted(next);
  } else if (simulation.correcting) {
    tracking.answerCorrected(next);
  } else {
    tracking.stepPassed(next);
  }
  move(next);
}

function trackedAsOf(questions: readonly AskedQuestion[], id: string): string {
  return questions.find((question) => question.id === id)?.trackedAs ?? id;
}

function withRemembered(handlers: Actions, remember: () => void): Actions {
  return {
    ...handlers,
    next: () => {
      remember();
      handlers.next();
    },
  };
}

function withRestart(handlers: Actions, autoAdvance: AutoAdvance) {
  return {
    ...handlers,
    autoAdvances: autoAdvance.autoAdvances,
    answer: (id: string, answer: Answer | Unanswered) => {
      autoAdvance.onInput();
      handlers.answer(id, answer);
    },
  };
}

function actions({
  simulation,
  view,
  tracking,
  setDraft,
  move,
  check,
  closing,
}: Context): Actions {
  return {
    answer: (id, answer) => {
      setDraft(simulation.answerOnPage(view.draft, id, answer));
      tracking.answered(trackedAsOf(view.questions, id));
    },
    reveal: (question, action, open) => {
      setDraft(DraftAnAnswerService.reveal(view.draft, question, action, open));
    },
    next: () =>
      goNext({ simulation, view, tracking, setDraft, move, check, closing }),
    back: () => move(simulation.back()),
    revisit: (question) => {
      const revisited = simulation.revisit(question, view.draft);
      if (revisited) move(revisited, question);
    },
  };
}
