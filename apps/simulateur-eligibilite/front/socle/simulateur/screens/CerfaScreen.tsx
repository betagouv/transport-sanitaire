// Le résultat du cerfa, le second du parcours, et ce qu'il partage avec le
// premier (`ResultatScreen.tsx`) : la trace de debug et les boutons. Le modèle
// fournit son titre, son texte et son cerfa ; la page les range ici, de haut en
// bas (C03 du contrat d'intégration) : le stepper, titré du document ; le
// texte, une fois le document prêt, l'état de sa génération d'ici là ;
// « Précédent », « Faire une nouvelle simulation » et, à droite, l'avis
// une fois le document prêt (V02) ; « Imprimer » et « Télécharger » ; l'aperçu
// du document.
//
// Le stepper ne dit « Préparation terminée. » qu'avec un document prêt : pas
// pendant sa génération, ni après un échec, ni tant qu'un texte se réécrit.
// D'ici là, il prend le titre d'attente du modèle, s'il en donne un.
//
// Un texte strict qui ne tient pas se réécrit au-dessus des actions. La
// simulation garde son brouillon et son texte validé : le
// texte validé remplace celui du modèle, et chaque validation remonte le
// document, régénéré. Le focus va alors au titre de la page. Un texte relu en
// fin de complément arrive ici validé, et le document, déjà généré
// (`Simulateur.tsx`, `prepared`) : la page s'ouvre sur son PDF prêt. Elle ne
// génère plus elle-même que le document d'un texte qu'elle a fait réécrire.

import { type ReactNode, useRef, useState } from "react";
import type { Context } from "../../../../core/socle/questionnaire-engine";
import type { Simulation } from "../../../../core/socle/simulation";
import {
  type Button,
  type ButtonTracking,
  type DocumentTracking,
  useDocumentTracking,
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

// « Précédent » revient au second questionnaire, jamais avant le verrou. La
// préconisation affichée est celle que le verrou a figée. Le cerfa se télécharge
// tel que le résultat l'affiche, daté du jour où le complément a été validé.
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
  const edits = editsOf(simulation, onChange, () => titleRef.current?.focus());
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
        actions={{ onReopen: () => onChange(simulation.reopen()), onRestart }}
        feedback={feedbackOf(model, context)}
        edits={edits}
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

// Sous le texte : revenir au questionnaire, ou recommencer, et l'avis à droite.
// La barre suit celle du premier résultat (`resultat-screen.css`). Rien ne
// s'imprime.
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

// ---- implémentation ----

// Le document arrive-t-il prêt ? Son PDF est généré, sans texte à réécrire.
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

// Les textes réécrits de la simulation : chaque frappe et chaque validation
// donnent une nouvelle simulation.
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

// Le cerfa de la préconisation figée, daté du jour où le complément a été
// validé, rien quand elle n'en donne pas. Le modèle peut tenir la place de son
// aperçu. Le texte et l'avis attendent que son PDF soit prêt ; les boutons le
// précèdent. Sans cerfa, le texte et les boutons restent, sans avis. Le journal
// reçoit le document prêt, tel qu'il se télécharge, avec ses boutons, chaque
// échec, et chaque clic.
type CerfaProps = {
  model: Model;
  /** Le contexte où se lisent les entrées du cerfa. */
  context: Context;
  /** Le texte du résultat. */
  text: ReactNode;
  input: CerfaInput;
  actions: CerfaActionsProps;
  feedback: FeedbackOffer | null;
  edits: Edits;
  /** Le PDF du document, déjà généré. */
  prepared: GeneratedCerfa | undefined;
  /** Le document est prêt, ou ne l'est plus. */
  onPrepared: (prepared: boolean) => void;
};

// Les textes réécrits, et ceux qui sont validés.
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

// Le document prêt, raté, puis retiré : le journal l'apprend, et le stepper sait
// s'il est prêt.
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

// Ce qui précède le document : l'avis attend que son PDF soit prêt.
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

// Les boutons que le document prêt offre au journal : les siens, et l'avis.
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
