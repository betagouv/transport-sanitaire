import {
  type SheetUseCases,
  sheetUseCases,
} from "../../../front/socle/simulateur";
import type { SheetPdf } from "../../../front/socle/simulateur/sheet/sheet-pdf.port";

const pdfFacticeDeLaFeuille: SheetPdf = {
  async photograph() {
    return document.createElement("canvas");
  },
  async assemble() {
    return new Blob(["%PDF-factice"], { type: "application/pdf" });
  },
};

export function casDUsageDeLaFeuilleFactice(): SheetUseCases {
  return sheetUseCases(pdfFacticeDeLaFeuille);
}
