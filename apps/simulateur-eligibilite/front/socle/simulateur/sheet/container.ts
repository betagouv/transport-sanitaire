// L'assemblage des cas d'usage de la feuille : un par geste de l'écran, branché
// sur le PDF que le conteneur du navigateur choisit.

import { MakeTheSheetPdf } from "./make-the-sheet-pdf.usecase";
import type { SheetPdf } from "./sheet-pdf.port";

/** Préparer le PDF de la feuille. */
export type SheetUseCases = ReturnType<typeof sheetUseCases>;

export function sheetUseCases(pdf: SheetPdf): {
  makeTheSheetPdf: MakeTheSheetPdf;
} {
  return {
    makeTheSheetPdf: new MakeTheSheetPdf(pdf),
  };
}
