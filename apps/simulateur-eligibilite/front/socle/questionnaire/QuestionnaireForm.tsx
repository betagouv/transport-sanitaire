import type { ComponentType, FormEvent } from "react";
import type { AnyCibles } from "../../../core/socle/decision-engine";
import type {
  Answers,
  QuestionnairePart,
  Validated,
} from "../../../core/socle/questionnaire-engine";

import { useGoBack } from "../analytics";
import { QuestionFields } from "./QuestionFields";
import type {
  QuestionnaireOptions,
  QuestionnaireScreen,
} from "./questionnaire.hook";
import { useQuestionnaire } from "./questionnaire.hook";
import { useFocusReturn } from "./return-the-focus.hook";
import { NextStep, Stepper } from "./Stepper";
import { ScrollToTheTopService } from "./scroll-to-the-top.service";

type Props = QuestionnaireOptions & {
  parts: readonly QuestionnairePart[];
  partsBefore?: number;
  partCount: number;
  endLabel: string;
  onRestart: () => void;
  DebugTrace?: ComponentType<DebugTraceProps>;
};

export type DebugTraceProps = {
  title: string;
  pages: ReadonlyArray<{ id: string }>;
  currentPage?: string;
  questions?: ReadonlyArray<{ id: string; label: string }>;
  draft?: Answers;
  answers: Answers;
  validated?: Validated;
  faits?: Readonly<Record<string, unknown>>;
  cibles?: AnyCibles;
};

export function QuestionnaireForm({
  parts,
  partsBefore = 0,
  partCount,
  endLabel,
  onRestart,
  DebugTrace,
  ...options
}: Props) {
  const questionnaire = useQuestionnaire(options);
  const pageForm = usePageForm(questionnaire);
  const part = parts.findIndex((p) => p.pages.includes(questionnaire.page));
  const stepper = { parts, part, partsBefore, partCount };

  return (
    <>
      <div
        key={questionnaire.page.id}
        ref={enterPage}
        data-focus={questionnaire.focus}
      >
        <PartStepper {...stepper} />
        <form {...pageForm}>
          <PageFields
            questionnaire={questionnaire}
            counterOf={options.counterOf}
          />
          <NavigationButtons
            questionnaire={questionnaire}
            endLabel={endLabel}
            onRestart={onRestart}
          />
        </form>
      </div>
      {DebugTrace && <DebugTrace {...traceOf(questionnaire)} />}
    </>
  );
}

function usePageForm(questionnaire: QuestionnaireScreen) {
  const onFocus = useFocusReturn();
  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    questionnaire.next();
  };
  return { onFocus, onSubmit };
}

function PageFields({
  questionnaire,
  counterOf,
}: Pick<QuestionnaireOptions, "counterOf"> & {
  questionnaire: QuestionnaireScreen;
}) {
  const { closing } = questionnaire;
  return (
    <>
      <div inert={closing?.frozen}>
        <QuestionFields questionnaire={questionnaire} counterOf={counterOf} />
        {closing?.below}
      </div>
      {closing?.after}
    </>
  );
}

function enterPage(screen: HTMLDivElement | null) {
  if (!screen) return;
  ScrollToTheTopService.scroll(screen.ownerDocument);
  const focused = `[data-question="${screen.dataset.focus}"]`;
  const title =
    screen.querySelector<HTMLElement>(`${focused} legend, ${focused} label`) ??
    screen.querySelector<HTMLElement>("form legend, form label");
  if (!title) return;
  title.tabIndex = -1;
  title.focus({ preventScroll: true });
}

function PartStepper({
  parts,
  part,
  partsBefore,
  partCount,
}: Pick<Props, "parts" | "partCount"> & { part: number; partsBefore: number }) {
  const next = parts[part + 1];
  return (
    <Stepper
      title={parts[part]?.title}
      level={1}
      part={partsBefore + part + 1}
      total={partCount}
      details={next && <NextStep label={next.title} />}
    />
  );
}

function traceOf(questionnaire: QuestionnaireScreen): DebugTraceProps {
  return {
    title: "chemin parcouru",
    pages: questionnaire.pages,
    currentPage: questionnaire.page.id,
    questions: questionnaire.questions.map(({ id, label }) => ({ id, label })),
    draft: questionnaire.draft,
    answers: questionnaire.answers,
    validated: questionnaire.validated,
  };
}

function NavigationButtons({
  questionnaire,
  endLabel,
  onRestart,
}: {
  questionnaire: QuestionnaireScreen;
  endLabel: string;
  onRestart: () => void;
}) {
  return (
    <div
      className="fr-btns-group fr-btns-group--inline"
      style={{ marginTop: "2rem" }}
    >
      {questionnaire.hasPrevious && (
        <BackButton questionnaire={questionnaire} />
      )}
      {questionnaire.offersRestart && <RestartButton onClick={onRestart} />}
      {!questionnaire.autoAdvances && (
        <button
          type="submit"
          className="fr-btn"
          disabled={
            questionnaire.hasPendingQuestions || questionnaire.closing?.blocked
          }
        >
          {questionnaire.isLast ? endLabel : "Suivant"}
        </button>
      )}
    </div>
  );
}

function BackButton({ questionnaire }: { questionnaire: QuestionnaireScreen }) {
  const goBack = useGoBack(questionnaire.back);
  return (
    <button
      type="button"
      className="fr-btn fr-btn--secondary"
      disabled={questionnaire.closing?.frozen}
      onClick={goBack}
    >
      Précédent
    </button>
  );
}

function RestartButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      className="fr-btn fr-btn--secondary"
      onClick={onClick}
    >
      Faire une nouvelle simulation
    </button>
  );
}
