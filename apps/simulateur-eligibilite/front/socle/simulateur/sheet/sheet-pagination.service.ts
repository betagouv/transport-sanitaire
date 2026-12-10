import type {
  MeasuredIllustration,
  NotPrinting,
  PageSlice,
  PrintLayout,
  SheetMeasures,
} from "./print-layout.types";

export class SheetPaginationService {
  static readonly #PAGE_HEIGHT_MM = 297;

  static readonly #PAGE_MARGIN_MM = 9;

  static readonly #ROUNDING_RESERVE_MM = 0.5;

  static readonly #FITS =
    SheetPaginationService.#PAGE_HEIGHT_MM -
    2 * SheetPaginationService.#PAGE_MARGIN_MM -
    SheetPaginationService.#ROUNDING_RESERVE_MM;

  static printLayoutOf(measures: SheetMeasures): PrintLayout {
    const { height, followUp } = measures;
    const fits = SheetPaginationService.#FITS;
    if (height <= fits) return { kind: "one-page", pages: 1 };
    if (!followUp || followUp.height > fits || followUp.top > fits) {
      return { kind: "flowing", pages: Math.ceil(height / fits) };
    }
    const free = fits - followUp.top;
    return {
      kind: "two-pages",
      pages: 2,
      illustrationZone: SheetPaginationService.#grownZone(
        measures.illustrations,
        free,
      ),
    };
  }

  static pageSlicesOf(
    layout: PrintLayout,
    paper: { height: number; followUpTop: number | undefined },
  ): PageSlice[] {
    const { height, followUpTop } = paper;
    const breaks =
      layout.kind === "two-pages" && followUpTop !== undefined
        ? [0, followUpTop]
        : [0];
    return breaks.flatMap((top, rang) =>
      SheetPaginationService.#pagesBetween(top, breaks[rang + 1] ?? height),
    );
  }

  static paperAttributes(layout: PrintLayout | NotPrinting) {
    if (layout === null) return {};
    return {
      "data-paper": "",
      "data-print-layout": layout.kind,
      "data-print-pages": layout.pages,
      style: SheetPaginationService.#zoneStyle(layout),
    };
  }

  static #grownZone(
    illustrations: readonly MeasuredIllustration[],
    free: number,
  ): number {
    const base = Math.max(0, ...illustrations.map((zone) => zone.zoneHeight));
    const useful = Math.max(
      base,
      ...illustrations.map(({ zoneWidth, ratio }) =>
        ratio ? zoneWidth / ratio : 0,
      ),
    );
    return Math.floor(Math.min(base + free, useful) * 10) / 10;
  }

  static #pagesBetween(top: number, bottom: number): PageSlice[] {
    const slices: PageSlice[] = [];
    for (
      let start = top;
      start < bottom;
      start += SheetPaginationService.#FITS
    ) {
      slices.push({
        top: start,
        height: Math.min(SheetPaginationService.#FITS, bottom - start),
      });
    }
    return slices;
  }

  static #zoneStyle(layout: PrintLayout): Record<string, string> {
    if (layout.kind !== "two-pages") return {};
    return {
      "--socle-sheet-illustration-zone": `${layout.illustrationZone}mm`,
    };
  }
}
