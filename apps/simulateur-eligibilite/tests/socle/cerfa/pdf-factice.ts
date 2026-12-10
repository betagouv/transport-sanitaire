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

export function casDUsageDuCerfaFactice(
  maximum = TOUJOURS_ASSEZ,
  mesurer?: Mesurer,
): CerfaUseCases {
  return cerfaUseCases(pdfFactice(maximum, mesurer));
}
