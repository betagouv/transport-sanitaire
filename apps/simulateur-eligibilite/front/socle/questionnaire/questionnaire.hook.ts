// Le questionnaire à l'écran : la page ouverte de la simulation, son brouillon,
// ce qu'il reste à répondre, et ce que font ses boutons et ses liens. La
// simulation sait valider une page, avancer, reculer et rouvrir une réponse à
// revoir (`core/socle/simulation/`) ; l'écran n'y ajoute que le brouillon,
// l'avancement automatique, le focus et la mesure d'audience.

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
import { type Move, useOpenedPage } from "./opened-page.hook";
import { usePlacement } from "./placement.hook";
import type { Placement } from "./placement.vo";
import type { RememberedPlacements } from "./remembered-placements.entity";
import {
  RevisitAnAnswerService,
  type RevisitLink,
} from "./revisit-an-answer.service";

export type QuestionnaireOptions = {
  // La simulation, sur la page que le questionnaire affiche.
  simulation: Simulation;
  // La simulation après un bouton : la page suivante, la précédente, ou
  // l'étape qui suit quand la dernière page est validée.
  onChange: (simulation: Simulation) => void;
  // La mesure d'audience compte-t-elle ce questionnaire ? Le journal les suit
  // tous les deux.
  counted: boolean;
  // Ce qui clôt le questionnaire sous sa dernière page. Sans lui, rien.
  closingOf?: ClosingOf;
  // Le compteur d'une question, pour sa saisie. Sans lui, aucun.
  counterOf?: CounterOf;
  // Les placements des pages validées, gardés au-delà du questionnaire : un
  // retour depuis un résultat les retrouve.
  placements: RememberedPlacements;
};

type View = {
  page: Page;
  // Les pages affichées, pour la trace de debug.
  pages: readonly Page[];
  questions: readonly AskedQuestion[];
  // Les réponses de la page telles qu'elles sont à l'écran. Elles ne comptent
  // qu'une fois la page validée.
  draft: Answers;
  answers: Answers;
  // Les questions validées, pour la trace de debug.
  validated: Validated;
  hasPrevious: boolean;
  // Une question affichée attend encore sa réponse, ou une réponse bien
  // formée, ou qui tienne là où son compteur la mesure : « Suivant » est grisé.
  hasPendingQuestions: boolean;
  // Une réponse saisie en contredit une autre : « Suivant » le dit au clic, et
  // la page reste (SQ-28).
  hasInconsistencies: boolean;
  // Une réponse de la page bloque, et son blocage propose de faire une
  // nouvelle simulation.
  offersRestart: boolean;
  // Avancer termine le questionnaire au lieu d'ouvrir une autre page.
  isLast: boolean;
  // La question qui prend le focus à l'entrée de la page : celle qu'un lien
  // vient de rouvrir. Aucune : la première.
  focus: string | undefined;
};

type Actions = {
  answer: (id: string, answer: Answer | Unanswered) => void;
  next: () => void;
  back: () => void;
  // Rouvre la page de cette réponse à revoir.
  revisit: (question: string) => void;
};

export type QuestionnaireScreen = View &
  Actions & {
    // La page avancera d'elle-même : le bouton « Suivant » n'a pas à s'afficher.
    autoAdvances: boolean;
    // Les incohérences s'affichent : on a tenté de quitter la page. Une page
    // qui avance d'elle-même le tente à chaque choix.
    showsInconsistencies: boolean;
    // Ce qui clôt le questionnaire : la page est la dernière, et répondue.
    closing: Closing | NoClosing;
    // Les liens vers les réponses à revoir de cette question.
    revisitsOf: (question: AskedQuestion) => readonly RevisitLink[];
    // Où chaque question s'affiche : à son rang, ou dans le panneau d'une
    // réponse de la page.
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
    questions: view.questions.map(({ id }) => id),
    counted,
    // Un questionnaire qui a déjà des réponses reprend : son début n'est pas réémis.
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

// ---- implémentation ----

// Une page autonome avance d'elle-même, sauf pendant une correction, et sauf
// si elle clôt le questionnaire : ce qui s'y relit attend son bouton.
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

// Les liens vers les réponses à revoir, de la question d'une page.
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
  // Montre les incohérences de la page : on a tenté de la quitter.
  check: () => void;
  closing: Closing | NoClosing;
};

// Le brouillon passe par-dessus les réponses validées : ce que la page pose
// peut en dépendre.
function read(
  simulation: Simulation,
  draft: Answers,
  focus: string | undefined,
  counting: CountATextService,
): View {
  const { page } = simulation;
  const questions = simulation.questionsOn(page, draft);
  const hasPendingQuestions = questions.some(
    (question) =>
      !question.isFilledBy(draft[question.id]) ||
      counting.of(question.id, draft[question.id]).errors.length > 0,
  );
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

// Valider la page garde l'ordre de ses sélections : un retour la rouvre avec
// ses panneaux à la même place.
function withRemembered(handlers: Actions, remember: () => void): Actions {
  return {
    ...handlers,
    next: () => {
      remember();
      handlers.next();
    },
  };
}

// Toute saisie relance l'avancement automatique, même au retour sur une page
// déjà répondue, où le bouton « Suivant » était revenu.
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

// Une correction n'est pas une étape de plus du parcours : la mesure d'audience
// n'en compte que la fin du questionnaire, si elle y mène.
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
    // Une saisie vide les questions de la page qui en dépendent, et celles
    // qu'elle ne pose plus (`AnsweredQuestionnaire.answerOn`).
    answer: (id, answer) => {
      setDraft(simulation.answerOnPage(view.draft, id, answer));
      tracking.answered(id);
    },
    next: () => {
      // Le bouton est déjà désactivé, ceci couvre une soumission au clavier.
      if (view.hasPendingQuestions || closing?.blocked) return;
      // Une incohérence se dit au clic, et la page reste avec ses saisies.
      if (view.hasInconsistencies) return check();
      const validated = simulation.validate(view.draft);
      const next = closing ? closing.commit(validated) : validated;
      if (next.stage.name !== simulation.stage.name) {
        tracking.questionnaireCompleted(next);
      } else if (simulation.correcting) {
        tracking.answerCorrected(next);
      } else {
        tracking.stepPassed(next);
      }
      move(next);
    },
    // Reculer ne valide rien : le brouillon de la page quittée est abandonné.
    back: () => move(simulation.back()),
    revisit: (question) => {
      const revisited = simulation.revisit(question, view.draft);
      if (revisited) move(revisited, question);
    },
  };
}
