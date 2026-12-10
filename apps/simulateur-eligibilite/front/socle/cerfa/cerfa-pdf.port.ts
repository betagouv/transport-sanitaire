import type { StrictEntry } from "./cerfa.types";
import type {
  Drawn,
  FieldEntry,
  Filled,
  FillOptions,
  Flattened,
  MeasureStrictText,
  PdfBytes,
  StrictLineMeasure,
} from "./cerfa-pdf.types";

export interface CerfaPdf {
  fill(
    template: PdfBytes,
    entries: readonly FieldEntry[],
    options?: FillOptions,
  ): Promise<Filled>;

  flatten(pdf: Uint8Array, drawn?: Drawn): Promise<Flattened>;

  lineMeasurers(
    entries: readonly StrictEntry[],
  ): Promise<ReadonlyMap<string, StrictLineMeasure>>;

  measureStrictTexts(
    template: PdfBytes,
    entries: readonly StrictEntry[],
  ): Promise<MeasureStrictText>;
}
