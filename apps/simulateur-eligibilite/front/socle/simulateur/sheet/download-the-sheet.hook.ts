// Le téléchargement de la feuille en PDF. Le PDF se prépare au clic, sur la
// feuille telle qu'elle est affichée, comme le bouton de l'éditeur : pendant
// ce temps, l'action attend. Un PDF arrivé après qu'on a quitté la feuille ne
// sort pas (`cerfa/pdf/PdfActionButton.tsx`). Un échec se dit ; un nouveau clic réessaie.

import { type RefObject, useRef, useState } from "react";
import { DownloadAPdfService, PdfFileName, useShown } from "../../cerfa";
import type { SheetUseCases } from "./container";
import { useSheetUseCases } from "./sheet-use-cases-in-the-tree.hook";

/** Où en est le téléchargement. */
export type DownloadStatus = "idle" | "preparing" | "failed";

export function useSheetDownload(sheet: RefObject<HTMLElement | null>): {
  status: DownloadStatus;
  save: () => Promise<void>;
} {
  const [status, setStatus] = useState<DownloadStatus>("idle");
  const preparing = useRef(false);
  const shown = useShown();
  const useCases = useSheetUseCases();
  const save = async (): Promise<void> => {
    if (preparing.current || !sheet.current) return;
    preparing.current = true;
    setStatus("preparing");
    const pdf = await prepared(useCases, sheet.current);
    preparing.current = false;
    if (!shown.current) return;
    if (pdf !== FAILED) {
      const name = new PdfFileName("fiche-patient", new Date()).value;
      DownloadAPdfService.download(pdf, name);
    }
    setStatus(pdf === FAILED ? "failed" : "idle");
  };
  return { status, save };
}

// ---- implémentation ----

const FAILED = "failed";

// Une préparation qui ne rejette jamais : son échec est un état de l'écran.
async function prepared(
  useCases: SheetUseCases | null,
  sheet: HTMLElement,
): Promise<Blob | typeof FAILED> {
  try {
    if (!useCases) throw new Error("Aucun cas d'usage de la feuille.");
    return await useCases.makeTheSheetPdf.execute(sheet);
  } catch (cause) {
    console.error("[feuille] PDF impossible.", cause);
    return FAILED;
  }
}
