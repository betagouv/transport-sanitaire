import { PDFDocument, type PDFFont, StandardFonts } from "pdf-lib";
import type { StrictEntry } from "../cerfa.types";
import type { MeasureStrictText, PdfBytes } from "../cerfa-pdf.types";
import {
  StrictLine,
  type StrictMeasurer,
  StrictText,
} from "./strict-text.service";
import { WriteATextService } from "./write-a-text.service";

export class MeasureStrictTextsService {
  static async of(
    template: PdfBytes,
    entries: readonly StrictEntry[],
  ): Promise<MeasureStrictText> {
    const document = await PDFDocument.load(template);
    const font = await document.embedFont(StandardFonts.Helvetica);
    const measures = measurersOf(document, font, entries);
    return (entry, text) => {
      const measure = measures.get(entry);
      if (!measure) throw new Error(`« ${entry} » n'est pas un texte strict.`);
      return measure.measure(text);
    };
  }

  static async lineMeasurersOf(
    entries: readonly StrictEntry[],
  ): Promise<Map<string, StrictMeasurer>> {
    const document = await PDFDocument.create();
    const font = await document.embedFont(StandardFonts.Helvetica);
    const drawn = entries.filter(({ place }) => "width" in place);
    return measurersOf(document, font, drawn);
  }
}

function measurersOf(
  document: PDFDocument,
  font: PDFFont,
  entries: readonly StrictEntry[],
): Map<string, StrictMeasurer> {
  return new Map(
    entries.map(({ entry, layout, place }) => {
      const measurer =
        "field" in place
          ? new StrictText(
              WriteATextService.fieldOf(document, place.field),
              font,
              layout,
            )
          : new StrictLine(font, place.width, layout.size);
      return [entry, measurer];
    }),
  );
}
