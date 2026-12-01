// Le PDF des tests d'écran qui ne portent pas sur le PDF de la feuille : un
// port qui ne charge ni `pdf-lib` ni `modern-screenshot` et ne dessine rien.
// Les vrais se chargent par `import()` ; un test qui
// s'arrête avant la fin de ce chargement laisse le module à moitié chargé aux
// fichiers suivants du même worker (`isolate: false`). Seul le test du PDF de
// la feuille demande le vrai.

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

/** Les cas d'usage de la feuille sur un PDF factice : rien ne se charge. */
export function casDUsageDeLaFeuilleFactice(): SheetUseCases {
  return sheetUseCases(pdfFacticeDeLaFeuille);
}
