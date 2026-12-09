import type { StrictEntry } from "../cerfa.types";
import type { CerfaPdf } from "../cerfa-pdf.port";
import type {
  Drawn,
  FieldEntry,
  Filled,
  FillOptions,
  Flattened,
  MeasureStrictText,
  PdfBytes,
  StrictLineMeasure,
} from "../cerfa-pdf.types";

export class PdfLibCerfaAdapter implements CerfaPdf {
  readonly #load: () => Promise<Pieces>;
  #pieces: Promise<Pieces> | undefined;

  constructor(load: () => Promise<Pieces> = loadPieces) {
    this.#load = load;
  }

  async fill(
    template: PdfBytes,
    entries: readonly FieldEntry[],
    options?: FillOptions,
  ): Promise<Filled> {
    const { FillTheFormService } = await this.#loaded();
    return FillTheFormService.fill(template, entries, options);
  }

  async flatten(pdf: Uint8Array, drawn?: Drawn): Promise<Flattened> {
    const { FlattenTheFormService } = await this.#loaded();
    return FlattenTheFormService.flatten(pdf, drawn);
  }

  async lineMeasurers(
    entries: readonly StrictEntry[],
  ): Promise<ReadonlyMap<string, StrictLineMeasure>> {
    const { MeasureStrictTextsService } = await this.#loaded();
    return MeasureStrictTextsService.lineMeasurersOf(entries);
  }

  async measureStrictTexts(
    template: PdfBytes,
    entries: readonly StrictEntry[],
  ): Promise<MeasureStrictText> {
    const { MeasureStrictTextsService } = await this.#loaded();
    return MeasureStrictTextsService.of(template, entries);
  }

  #loaded(): Promise<Pieces> {
    this.#pieces ??= this.#load().catch((cause: unknown) => {
      this.#pieces = undefined;
      throw cause;
    });
    return this.#pieces;
  }
}

type Pieces = Awaited<ReturnType<typeof loadPieces>>;

async function loadPieces() {
  const [{ FillTheFormService }, { FlattenTheFormService }, measure] =
    await Promise.all([
      import("./fill-the-form.service"),
      import("./flatten-the-form.service"),
      import("./measure-strict-texts.service"),
    ]);
  return {
    FillTheFormService,
    FlattenTheFormService,
    MeasureStrictTextsService: measure.MeasureStrictTextsService,
  };
}
