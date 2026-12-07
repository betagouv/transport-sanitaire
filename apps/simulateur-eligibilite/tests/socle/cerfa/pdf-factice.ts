// Le PDF des tests d'écran qui ne portent pas sur le PDF : un port du cerfa
// qui ne charge ni `pdf-lib` ni ne dessine rien. Le vrai (`PdfLibCerfaAdapter`)
// se charge par `import()` ; un test qui s'arrête avant la fin de ce
// chargement laisse le module à moitié chargé aux fichiers suivants du même
// worker (`isolate: false`). Seuls les tests de `tests/socle/cerfa/` et ceux qui
// lisent le PDF de l'écran demandent le vrai, par `casDUsageDuCerfa`.

import { type CerfaUseCases, cerfaUseCases } from "../../../front/socle/cerfa";
import type { CerfaPdf } from "../../../front/socle/cerfa/cerfa-pdf.port";

const TOUJOURS_ASSEZ = 1_000;

type Mesurer = CerfaPdf["measureStrictTexts"];

const pdfFactice = (maximum: number, mesurer?: Mesurer): CerfaPdf => ({
  async fill() {
    return {
      pdf: new TextEncoder().encode("%PDF-factice"),
      overflows: [],
      overflowing: [],
      sizes: new Map(),
    };
  },
  async flatten(pdf) {
    return { pdf, drawnSizes: [] };
  },
  async lineMeasurers() {
    return new Map();
  },
  async measureStrictTexts(...pieces) {
    if (mesurer) return mesurer(...pieces);
    return (_entry, text) => ({
      fits: Array.from(text).length <= maximum,
      maximum,
    });
  },
});

/**
 * Les cas d'usage du cerfa sur un PDF factice : rien ne se charge. Un texte
 * strict y tient jusqu'à `maximum` caractères, à moins que `mesurer` ne dise
 * comment la mesure se charge.
 */
export function casDUsageDuCerfaFactice(
  maximum = TOUJOURS_ASSEZ,
  mesurer?: Mesurer,
): CerfaUseCases {
  return cerfaUseCases(pdfFactice(maximum, mesurer));
}
