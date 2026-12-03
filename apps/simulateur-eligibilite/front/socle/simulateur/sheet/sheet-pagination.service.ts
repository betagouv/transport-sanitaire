// La pagination de la feuille à remettre, décidée sur ses hauteurs mesurées en
// papier (`measure-on-paper.service.ts`) : une A4 si elle tient, sinon deux, la seconde
// ouverte au bloc de suivi. Sur deux pages, les dessins des cartes grandissent
// dans la place que la première laisse libre. Des fonctions pures, en
// millimètres : l'impression lit la mise en page, le PDF en tire ses pages.

import type {
  MeasuredIllustration,
  NotPrinting,
  PageSlice,
  PrintLayout,
  SheetMeasures,
} from "./print-layout.types";

/** Ce que la feuille porte pour s'imprimer. Rien : elle ne s'imprime pas. */
type PaperAttributes = {
  "data-paper"?: string;
  "data-print-layout"?: PrintLayout["kind"];
  "data-print-pages"?: number;
  style?: Record<string, string>;
};

export class SheetPaginationService {
  // La hauteur utile d'une A4 aux marges des gabarits, 297 − 2 × 9 mm, moins un
  // demi-millimètre de réserve contre les arrondis, comme le composant de
  // l'éditeur (§9.2).
  static readonly #FITS = 279 - 0.5;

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

  /**
   * Les pages du PDF, coupées où l'impression coupe : sur deux pages, au bloc de
   * suivi, mesuré sur la feuille à cette mise en page. Ce qui reste plus haut
   * qu'une page se coupe en tranches d'une page utile, comme une feuille en
   * anomalie.
   */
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

  /**
   * Ce que la feuille porte pour l'imprimer, et que le CSS lit : `data-paper`
   * la passe en papier, `data-print-layout` dit les sauts, et la variable la
   * hauteur des zones de dessin.
   */
  static paperAttributes(layout: PrintLayout | NotPrinting): PaperAttributes {
    if (layout === null) return {};
    return {
      "data-paper": "",
      "data-print-layout": layout.kind,
      "data-print-pages": layout.pages,
      style: SheetPaginationService.#zoneStyle(layout),
    };
  }

  // La zone grandit de toute la place libre, mais pas au-delà de la hauteur où
  // le plus étroit des dessins touche les bords : passé ce point, à 90 % de la
  // largeur comme de la hauteur (§8), aucun dessin ne grandirait plus. Elle ne
  // rapetisse jamais, et se tient au dixième de millimètre en dessous.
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

  // Des tranches d'une page utile, de `top` à `bottom`.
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
