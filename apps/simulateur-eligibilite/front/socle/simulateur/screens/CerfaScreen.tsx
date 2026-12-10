import { type ReactNode, useRef, useState } from "react";
import type { Context } from "../../../../core/socle/questionnaire-engine";
import type { Simulation } from "../../../../core/socle/simulation";
import {
  type Button,
  type ButtonTracking,
  type DocumentTracking,
  useDocumentTracking,
  useGoBack,
  useResultScreen,
} from "../../analytics";
import {
  CerfaDocument,
  type GeneratedCerfa,
  PdfFileName,
  type PdfSignals,
  type StrictTextEdits,
} from "../../cerfa";

import type { CerfaInput, Model } from "../../model.types";

import { SecondaryButton } from "../../ui";
import type { ScreenProps } from "../Simulateur";
import { BoundCerfaService } from "./bound-cerfa.service";
import { CerfaFrame } from "./CerfaFrame";
import { FeedbackLink, type FeedbackOffer, feedbackOf } from "./FeedbackLink";
import "./resultat-screen.css";

export function CerfaScreen({
  model,
  simulation,
  completedAt,
  DebugTrace,
  onChange,
  onRestart,
  prepared,
}: ScreenProps & { completedAt: Date; prepared?: GeneratedCerfa }) {
  const { title, pendingTitle, reading: lecture } = model.core.cerfa;
  const { Resultat } = model.cerfa;
  const context = simulation.resultContext(completedAt);
  const reading = lecture.in(context);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [ready, setReady] = useState(() => arrivesReady(prepared, simulation));
  useResultScreen("R3", simulation);
  const goBack = useGoBack(() => onChange(simulation.reopen()));
  return (
    <CerfaFrame
      title={(ready ? title : (pendingTitle ?? title)).in(context)}
      part={model.core.questionnaire.length + 1}
      trace={{ title: "cerfa", ...simulation.trace() }}
      DebugTrace={DebugTrace}
      titleRef={titleRef}
      prepared={ready}
    >
      <Cerfa
        model={model}
        context={context}
        text={<Resultat reading={reading} />}
        input={{ reading, completedAt }}
        actions={{ onReopen: goBack, onRestart }}
        feedback={feedbackOf(model, context)}
        edits={editsOf(simulation, onChange, () => titleRef.current?.focus())}
        prepared={prepared}
        onPrepared={setReady}
      />
    </CerfaFrame>
  );
}

type CerfaActionsProps = {
  readonly onReopen: () => void;
  readonly onRestart: () => void;
};

function CerfaActions({
  onReopen,
  onRestart,
  feedback,
  onFeedback,
}: CerfaActionsProps & {
  feedback: FeedbackOffer | null;
  onFeedback?: () => void;
}) {
  return (
    <div className="socle-page-actions fr-no-print">
      <div className="fr-btns-group fr-btns-group--inline-md">
        <SecondaryButton onClick={onReopen}>Précédent</SecondaryButton>
        <SecondaryButton onClick={onRestart}>
          Faire une nouvelle simulation
        </SecondaryButton>
        {feedback && <FeedbackLink offer={feedback} onClick={onFeedback} />}
      </div>
    </div>
  );
}

function arrivesReady(
  prepared: GeneratedCerfa | undefined,
  simulation: Simulation,
): boolean {
  return (
    prepared !== undefined &&
    prepared.overflowing.length === 0 &&
    Object.keys(simulation.edits.drafts).length === 0
  );
}

function editsOf(
  simulation: Simulation,
  onChange: (next: Simulation) => void,
  onValidated: () => void,
): Edits {
  const { edits } = simulation;
  return {
    drafts: edits.drafts,
    accepted: edits.accepted,
    onEdit: (entry, text) =>
      onChange(simulation.withEdits(edits.draft(entry, text))),
    onValidate: (entry) => {
      onChange(simulation.withEdits(edits.accept(entry)));
      onValidated();
    },
  };
}

type CerfaProps = {
  model: Model;
  context: Context;
  text: ReactNode;
  input: CerfaInput;
  actions: CerfaActionsProps;
  feedback: FeedbackOffer | null;
  edits: Edits;
  prepared: GeneratedCerfa | undefined;
  onPrepared: (prepared: boolean) => void;
};

type Edits = StrictTextEdits & { readonly accepted: Texts };
type Texts = Readonly<Record<string, string>>;

function Cerfa({
  model,
  context,
  text,
  input,
  actions,
  feedback,
  edits,
  prepared,
  onPrepared,
}: CerfaProps) {
  const { standIn, printLabel, downloadLabel } = model.cerfa;
  const tracking = useDocumentTracking(offered(feedback));
  const bound = BoundCerfaService.of(model, context);
  if (!bound)
    return (
      <>
        {text}
        <CerfaActions {...actions} feedback={null} />
      </>
    );
  const dto = BoundCerfaService.dtoOf(bound, context, edits.accepted);
  const file = new PdfFileName(bound.cerfa.fileName, input.completedAt).value;
  return (
    <CerfaDocument
      key={JSON.stringify(edits.accepted)}
      cerfa={bound.cerfa}
      dto={dto}
      edits={edits}
      prepared={prepared}
      date={input.completedAt}
      printLabel={printLabel}
      downloadLabel={downloadLabel}
      text={text}
      standIn={standIn?.(input)}
      above={aboveTheDocument(actions, feedback, tracking)}
      {...lifecycle(tracking, onPrepared, { file, dto })}
      signals={documentSignals(tracking)}
    />
  );
}

type Shown = Parameters<DocumentTracking["displayed"]>[0];

function lifecycle(
  tracking: DocumentTracking,
  onPrepared: (prepared: boolean) => void,
  shown: Omit<Shown, "typography">,
) {
  return {
    onReady: (typography: Shown["typography"]) => {
      onPrepared(true);
      tracking.displayed({ ...shown, typography });
    },
    onFailure: tracking.failed,
    onWithdrawn: () => {
      onPrepared(false);
      tracking.withdrawn();
    },
  };
}

function aboveTheDocument(
  actions: CerfaActionsProps,
  feedback: FeedbackOffer | null,
  tracking: ButtonTracking,
) {
  return (ready: boolean) => (
    <CerfaActions
      {...actions}
      feedback={ready ? feedback : null}
      onFeedback={() => tracking.pressed("feedback")}
    />
  );
}

function offered(feedback: FeedbackOffer | null): Button[] {
  return [
    "document_print",
    "document_download",
    ...(feedback ? (["feedback"] as const) : []),
  ];
}

function documentSignals(tracking: DocumentTracking): PdfSignals {
  return {
    onPrint: () => tracking.pressed("document_print"),
    onDownload: () => tracking.pressed("document_download"),
    onPrintLaunched: () => tracking.launched("print"),
    onDownloadLaunched: () => tracking.launched("download"),
    onDownloaded: tracking.delivered,
  };
}
