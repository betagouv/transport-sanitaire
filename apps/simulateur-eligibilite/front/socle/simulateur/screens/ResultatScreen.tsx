import type { ReactNode } from "react";
import {
  type Button,
  type ButtonTracking,
  type ResultCodes,
  useGoBack,
  useResultScreen,
  useResultTracking,
} from "../../analytics";
import type { PdfSignals } from "../../cerfa";
import type {
  FirstResult,
  FirstResultOrPromiseThatNeverRejects,
} from "../../model.types";
import { NextStep, Stepper } from "../../questionnaire";
import { SecondaryButton } from "../../ui";
import { CompletionService } from "../completion.service";
import type { ScreenProps } from "../Simulateur";
import { SheetViewer } from "../sheet/SheetViewer";
import {
  FeedbackLink,
  type FeedbackOffer,
  feedbackOf,
  onFirstResult,
} from "./FeedbackLink";
import { useLoaded } from "./first-result.hook";
import { FirstResultService } from "./first-result.service";
import "./resultat-screen.css";

export function ResultatScreen({
  model,
  simulation,
  onChange,
  DebugTrace,
  onRestart,
}: ScreenProps) {
  const parts = model.core.questionnaire;
  const trace = { title: "résultat", ...simulation.trace() };
  const context = simulation.resultContext(new Date());
  useResultScreen("R2", simulation);
  const goBack = useGoBack(() => onChange(simulation.reopen()));
  return (
    <>
      <Content
        result={new FirstResultService(model).of(simulation)}
        step={{ title: model.result.title, part: parts.length }}
        startLabel={new CompletionService(model).labelIn(context)}
        actions={{
          onReopen: goBack,
          onLock: () => onChange(simulation.lock()),
          onRestart,
        }}
        feedback={feedbackOf(model, context)}
        codes={model.resultCodes ? model.resultCodes.in(context) : null}
      />
      {DebugTrace && (
        <div className="fr-no-print">
          <DebugTrace {...trace} />
        </div>
      )}
    </>
  );
}

type Actions = {
  onReopen: () => void;
  onLock: () => void;
  onRestart: () => void;
};

type Completion = { label: string } | "none" | "pending";

type Buttons = Actions & {
  completion: Completion;
  feedback: FeedbackOffer | null;
  tracking: ButtonTracking;
};

type Step = { title: string; part: number };

type Placement = "below" | "above";

type ContentProps = {
  result: FirstResultOrPromiseThatNeverRejects;
  step: Step;
  startLabel: string | null;
  actions: Actions;
  feedback: FeedbackOffer | null;
  codes: ResultCodes | null;
};

function Content({
  result,
  step,
  startLabel,
  actions,
  feedback,
  codes,
}: ContentProps) {
  const loaded = useLoaded(result);
  const completion = completionOf(startLabel, loaded);
  const completes = typeof completion === "object";
  const canComplete = completion === "pending" ? null : completes;
  const offer = (loaded && onFirstResult(feedback, completes)) || null;
  const tracking = useResultTracking({
    loaded,
    canComplete,
    codes,
    buttons: offered(loaded, offer),
  });
  const buttons = { ...actions, completion, feedback: offer, tracking };
  return (
    <section aria-label={loaded?.label}>
      <div className="fr-no-print">
        <ResultStepper {...step} completion={buttons.completion} />
      </div>
      {loaded === null ? (
        <>
          <p aria-live="polite">Chargement du résultat…</p>
          <PageActions placement="below" {...buttons} />
        </>
      ) : (
        <Page result={loaded} buttons={buttons} />
      )}
    </section>
  );
}

function offered(
  loaded: FirstResult | null,
  feedback: FeedbackOffer | null,
): Button[] {
  return [
    ...(loaded?.sheet
      ? (["patient_sheet_print", "patient_sheet_download"] as const)
      : []),
    ...(feedback ? (["feedback"] as const) : []),
  ];
}

function sheetSignals(tracking: ButtonTracking): PdfSignals {
  return {
    onPrint: () => tracking.pressed("patient_sheet_print"),
    onDownload: () => tracking.pressed("patient_sheet_download"),
  };
}

function completionOf(
  startLabel: string | null,
  loaded: FirstResult | null,
): Completion {
  if (startLabel === null || loaded?.terminal) return "none";
  if (loaded === null) return "pending";
  return { label: startLabel };
}

function ResultStepper({
  title,
  part,
  completion,
}: Step & { completion: Completion }) {
  return (
    <Stepper
      title={title}
      part={part}
      total={completion === "none" ? part : part + 1}
      details={detailsOf(completion)}
    />
  );
}

function detailsOf(completion: Completion): ReactNode {
  if (completion === "pending") return null;
  if (completion === "none") {
    return <span className="fr-text--bold">Évaluation terminée.</span>;
  }
  return <NextStep label={completion.label} />;
}

function titleClass({ tone, sheet }: FirstResult, buttons: Buttons): string {
  if (tone === "refusal") return "fr-h2 socle-result-title--refusal";
  const success = sheet !== undefined && typeof buttons.completion === "object";
  return success ? "fr-h2 socle-result-title--success" : "fr-h2";
}

function Page({ result, buttons }: { result: FirstResult; buttons: Buttons }) {
  const { title, intro, body, sheet } = result;
  const page = (
    <>
      <h1 className={titleClass(result, buttons)}>{title}</h1>
      {intro && <p className="fr-text--lg">{intro}</p>}
      {body}
    </>
  );
  if (!sheet) {
    return (
      <>
        {page}
        <PageActions placement="below" {...buttons} />
      </>
    );
  }
  return (
    <>
      <div className="fr-no-print">{page}</div>
      <PageActions placement="above" {...buttons} />
      <SheetViewer sheet={sheet} signals={sheetSignals(buttons.tracking)} />
    </>
  );
}

function PageActions({
  placement,
  completion,
  onReopen,
  onLock,
  onRestart,
  feedback,
  tracking,
}: Buttons & { placement: Placement }) {
  return (
    <div
      className={`socle-page-actions socle-page-actions--${placement} fr-no-print`}
    >
      <div className="fr-btns-group fr-btns-group--inline-md">
        <SecondaryButton onClick={onReopen}>Précédent</SecondaryButton>
        <SecondaryButton onClick={onRestart}>
          Faire une nouvelle simulation
        </SecondaryButton>
        {feedback && (
          <FeedbackLink
            offer={feedback}
            onClick={() => tracking.pressed("feedback")}
          />
        )}
        {typeof completion === "object" && (
          <button
            type="button"
            className="fr-btn socle-page-actions__completion"
            onClick={onLock}
          >
            {completion.label}
          </button>
        )}
      </div>
    </div>
  );
}
