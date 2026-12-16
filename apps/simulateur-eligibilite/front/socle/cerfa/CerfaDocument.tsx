import { type ReactNode, useEffect, useRef } from "react";
import type { CerfaDto } from "../../../core/socle/cerfa";
import { CerfaPreview } from "./CerfaPreview";
import type { Cerfa, Typography } from "./cerfa.types";
import {
  type PdfAction,
  type Pending,
  type Prepared,
  type Settled,
  useAwaitedAction,
  useDownloadablePdf,
} from "./downloadable-pdf.hook";
import { GenerationStatus } from "./GenerationStatus";
import { DownloadAPdfService } from "./pdf/download-a-pdf.service";
import { PdfActionButton, type PdfSignals } from "./pdf/PdfActionButton";
import { PdfFileName } from "./pdf/pdf-file-name.vo";
import { PrintAPdfService } from "./pdf/print-a-pdf.service";
import { editorsOf, type StrictTextEdits, StrictTexts } from "./StrictTexts";

type Props<Dto extends CerfaDto> = {
  cerfa: Cerfa<Dto>;
  dto: Dto;
  date: Date;
  printLabel: string;
  downloadLabel: string;
  text?: ReactNode;
  standIn?: ReactNode;
  above?: (ready: boolean) => ReactNode;
  onReady?: (typography: Typography) => void;
  onFailure?: () => void;
  onWithdrawn?: () => void;
  signals?: PdfSignals;
  edits?: StrictTextEdits;
  prepared?: Prepared;
};

export function CerfaDocument<Dto extends CerfaDto>({
  cerfa,
  dto,
  date,
  printLabel,
  downloadLabel,
  text,
  standIn,
  above,
  onReady,
  onFailure,
  onWithdrawn,
  signals = {},
  edits,
  prepared,
}: Props<Dto>) {
  const preview = edits !== undefined && Object.keys(edits.drafts).length > 0;
  const downloadable = useDownloadablePdf(cerfa, dto, preview, prepared);
  const { settled, retry, awaited } = downloadable;
  const generated = settled?.status === "ready" ? settled : undefined;
  const overflowing = generated?.overflowing ?? [];
  const editing = preview || overflowing.length > 0;
  useSignals(editing ? undefined : settled, { onReady, onFailure });
  const ready = generated !== undefined && !editing;
  const signal = ready ? signals : {};
  const act = useAct(signal, new PdfFileName(cerfa.fileName, date).value);
  useAwaitedAction(awaited, ready ? generated?.pdf : undefined, act);
  useWithdrawal(ready, onWithdrawn);
  const onAction = (action: PdfAction) =>
    generated ? act(action, generated.pdf) : retry(action);
  return (
    <div className="fr-mb-4w fr-no-print">
      <Generation settled={settled} text={editing ? null : text} />
      {above?.(ready)}
      {edits && textEditors(cerfa, dto, edits, overflowing)}
      <PdfActions
        onAction={editing || !settled ? undefined : onAction}
        suspended={editing}
        printLabel={printLabel}
        downloadLabel={downloadLabel}
        signals={signal}
      />
      {standIn ??
        (generated && (edits || ready) && <CerfaPreview pdf={generated.pdf} />)}
    </div>
  );
}

function textEditors<Dto extends CerfaDto>(
  cerfa: Cerfa<Dto>,
  dto: Dto,
  edits: StrictTextEdits,
  overflowing: NonNullable<Prepared>["overflowing"],
) {
  const editors = editorsOf(cerfa, dto, edits.drafts, overflowing);
  return <StrictTexts cerfa={cerfa} editors={editors} edits={edits} />;
}

function useAct(signal: PdfSignals, fileName: string) {
  const print = usePrint();
  return (action: PdfAction, pdf: Blob) => {
    if (action === "print") {
      signal.onPrintLaunched?.();
      print(pdf);
      return;
    }
    signal.onDownloadLaunched?.();
    DownloadAPdfService.download(pdf, fileName);
    signal.onDownloaded?.();
  };
}

function useWithdrawal(ready: boolean, onWithdrawn?: () => void) {
  // biome-ignore lint/correctness/useExhaustiveDependencies: un retrait par PDF prêt
  useEffect(() => {
    if (ready) return () => onWithdrawn?.();
  }, [ready]);
}

function useSignals(
  settled: Settled | Pending,
  { onReady, onFailure }: Pick<Props<CerfaDto>, "onReady" | "onFailure">,
) {
  // biome-ignore lint/correctness/useExhaustiveDependencies: un signal par issue arrivée
  useEffect(() => {
    if (settled?.status === "ready") onReady?.(settled.typography);
    if (settled?.status === "failed") onFailure?.();
  }, [settled]);
}

function Generation({
  settled,
  text,
}: {
  settled: Settled | Pending;
  text: ReactNode;
}) {
  return (
    <>
      <GenerationStatus
        pending={settled === undefined}
        failed={settled?.status === "failed"}
      />
      {settled?.status === "ready" && text}
    </>
  );
}

type ActionsProps = {
  onAction: ((action: PdfAction) => void) | undefined;
  suspended: boolean;
  printLabel: string;
  downloadLabel: string;
  signals: PdfSignals;
};

function PdfActions({
  onAction,
  suspended,
  printLabel,
  downloadLabel,
  signals,
}: ActionsProps) {
  return (
    <ul className="fr-btns-group fr-btns-group--inline fr-btns-group--icon-left">
      <li>
        <PdfActionButton
          className="fr-btn fr-icon-printer-line"
          waiting={!onAction}
          onClick={() => {
            signals.onPrint?.();
            onAction?.("print");
          }}
        >
          {printLabel}
        </PdfActionButton>
      </li>
      <li>
        <PdfActionButton
          className="fr-btn fr-icon-download-line"
          waiting={!onAction}
          saysPreparing={!suspended}
          onClick={() => {
            signals.onDownload?.();
            onAction?.("download");
          }}
        >
          {downloadLabel}
        </PdfActionButton>
      </li>
    </ul>
  );
}

function usePrint(): (pdf: Blob) => void {
  const release = useRef<() => void>(undefined);
  useEffect(() => () => release.current?.(), []);
  return (pdf) => {
    release.current?.();
    release.current = PrintAPdfService.print(pdf);
  };
}
