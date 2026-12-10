import { type RefObject, useEffect, useRef } from "react";
import type { Simulation } from "../../../../core/socle/simulation";
import { RattachementSessionService } from "../../rattachement";
import type { AnalyticsUseCases } from "../container";
import type { Journey, PageValidation } from "../simulation/journey.entity";
import {
  useAnalyticsUseCases,
  useJourney,
} from "../use-cases-in-the-tree.hook";
import type { OpenedPage } from "./page-view.entity";
import type { QuestionnaireRun } from "./questionnaire-run.entity";

export type TrackingOptions = {
  simulation: Simulation;
  questions: readonly string[];
  counted: boolean;
  resumed: boolean;
};

export type QuestionnaireTracking = {
  answered: (question: string) => void;
  stepPassed: (next: Simulation) => void;
  answerCorrected: (next: Simulation) => void;
  questionnaireCompleted: (next: Simulation) => void;
};

export function useQuestionnaireTracking(
  options: TrackingOptions,
): QuestionnaireTracking {
  const { simulation, questions } = options;
  const useCases = useAnalyticsUseCases();
  const journeyOf = useJourney();
  const run = useQuestionnaireRun(useCases, options);
  usePageViews(useCases, journeyOf, simulation, questions);
  const gesture = (call: Gesture) => {
    const journey = journeyOf();
    if (useCases && run.current && journey)
      call(useCases, run.current, journey);
  };
  const validation = (next: Simulation) =>
    validationOf(simulation, questions, next);
  return {
    answered: (question) =>
      gesture((u, _, j) => u.answerAQuestion.execute(j, question)),
    stepPassed: (next) =>
      gesture((u, r, j) =>
        u.passAStep.execute(r, j, {
          page: rankOf(simulation) + 1,
          validation: validation(next),
        }),
      ),
    answerCorrected: (next) =>
      gesture((u, _, j) => u.correctAnAnswer.execute(j, validation(next))),
    questionnaireCompleted: (next) =>
      gesture((u, r, j) =>
        u.completeAQuestionnaire.execute(r, j, validation(next)),
      ),
  };
}

type Gesture = (
  useCases: AnalyticsUseCases,
  run: QuestionnaireRun,
  journey: Journey,
) => void;

function useQuestionnaireRun(
  useCases: AnalyticsUseCases | null,
  { simulation, counted, resumed }: TrackingOptions,
): RefObject<QuestionnaireRun | null> {
  const run = useRef<QuestionnaireRun | null>(null);
  const current = useRef(rankOf(simulation));
  current.current = rankOf(simulation);
  // biome-ignore lint/correctness/useExhaustiveDependencies: un passage par montage
  useEffect(() => {
    if (!useCases) return;
    const started = useCases.startAQuestionnaire.execute({
      rattachement: RattachementSessionService.enSession(),
      counted,
      resumed,
    });
    run.current = started;
    const onLeave = () =>
      useCases.leaveAQuestionnaire.execute(started, current.current);
    window.addEventListener("pagehide", onLeave);
    return () => window.removeEventListener("pagehide", onLeave);
  }, []);
  return run;
}

function usePageViews(
  useCases: AnalyticsUseCases | null,
  journeyOf: () => Journey | null,
  simulation: Simulation,
  questions: readonly string[],
): void {
  const opened = useRef<Simulation | null>(null);
  const shown = questions.join(" ");
  // biome-ignore lint/correctness/useExhaustiveDependencies: une page ouverte, ou d'autres questions
  useEffect(() => {
    const journey = journeyOf();
    if (!useCases || !journey) return;
    if (opened.current === simulation) {
      useCases.revealQuestions.execute(journey, questions);
      return;
    }
    opened.current = simulation;
    useCases.openAPage.execute(journey, openedPage(simulation, questions));
  }, [simulation, shown]);
}

function rankOf(simulation: Simulation): number {
  return simulation.pages().indexOf(simulation.page) + 1;
}

function openedPage(
  simulation: Simulation,
  questions: readonly string[],
): OpenedPage {
  const { part, first, last } = simulation.placeInPart;
  return { id: simulation.page.id, part, first, last, questions };
}

function validationOf(
  simulation: Simulation,
  questions: readonly string[],
  next: Simulation,
): PageValidation {
  const sameStage = next.stage.name === simulation.stage.name;
  return {
    questions,
    nextPart: sameStage ? next.placeInPart.part : null,
    changed: !next.validated.sameAs(simulation.validated),
  };
}
