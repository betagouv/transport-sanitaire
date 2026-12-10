import { MakeTheSheetPdf } from "./make-the-sheet-pdf.usecase";
import type { SheetPdf } from "./sheet-pdf.port";

export type SheetUseCases = ReturnType<typeof sheetUseCases>;

export function sheetUseCases(pdf: SheetPdf) {
  return {
    makeTheSheetPdf: new MakeTheSheetPdf(pdf),
  };
}
