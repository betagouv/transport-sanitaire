// La mesure de la feuille sur sa mise en page d'impression, et non sur son
// aspect d'écran. Une copie de la feuille passe en papier (`data-paper`) hors
// de l'écran, à la largeur utile d'une A4 : ses hauteurs donnent la
// pagination (`sheet-pagination.service.ts`). La feuille affichée ne bouge pas. Le
// bouton « Imprimer » attend d'abord les polices et les dessins ; `beforeprint`
// ne peut rien attendre et mesure tout de suite. Le PDF pose la même copie,
// à la mise en page retenue, et la photographie.

import type {
  MeasuredIllustration,
  NoDrawing,
  NoFollowUp,
  NotPrinting,
  PrintLayout,
} from "./print-layout.types";
import { SheetPaginationService } from "./sheet-pagination.service";

/** La copie en papier, et où son bloc de suivi commence, en millimètres. */
export type PaperCopy = {
  copy: HTMLElement;
  height: number;
  followUpTop: number | NoFollowUp;
};

/** La feuille affichée, et ses mesures sur papier. */
export class MeasureOnPaperService {
  // Les CSS fixent le millimètre à 96 / 25,4 pixels, quel que soit l'écran.
  static readonly #PIXELS_PER_MM = 96 / 25.4;

  // Un dessin qui ne se décode pas n'arrête pas l'impression.
  static readonly #STABLE_AFTER_MS = 2000;

  static readonly #ZONE = ".socle-illustrated-cards__media";

  readonly #sheet: HTMLElement;

  constructor(sheet: HTMLElement) {
    this.#sheet = sheet;
  }

  /** Les polices chargées et les dessins décodés, puis la mesure. */
  async whenStable(): Promise<PrintLayout> {
    await this.#stable();
    return this.now();
  }

  /** La mesure, tout de suite : la copie se pose, se mesure et se retire. */
  now(): PrintLayout {
    const host = this.#paperHost(null);
    try {
      const copy = host.firstElementChild as HTMLElement;
      return SheetPaginationService.printLayoutOf({
        ...MeasureOnPaperService.#heightsOf(copy),
        illustrations: this.#illustrationsOf(copy),
      });
    } finally {
      host.remove();
    }
  }

  /**
   * La copie en papier à la mise en page `layout`, posée hors de l'écran le
   * temps de `use`, puis retirée.
   */
  async onCopy<T>(
    layout: PrintLayout,
    use: (paper: PaperCopy) => Promise<T>,
  ): Promise<T> {
    const host = this.#paperHost(layout);
    try {
      const copy = host.firstElementChild as HTMLElement;
      const { height, followUp } = MeasureOnPaperService.#heightsOf(copy);
      return await use({ copy, height, followUpTop: followUp?.top });
    } finally {
      host.remove();
    }
  }

  static #millimetres(pixels: number): number {
    return pixels / MeasureOnPaperService.#PIXELS_PER_MM;
  }

  // La copie, à la mise en page `layout` et non à celle d'une impression en
  // cours : sur une page, son pied passe au bas de l'A4. La mesure passe `null`
  // et lit la feuille sans rien forcer. La copie est dans un hôte hors de
  // l'écran, à 190 mm de large, hors de la visionneuse : ce que l'écran étroit change à la feuille ne s'y applique pas.
  // L'hôte reste visible, pour que la photo du PDF voie la copie : il est hors
  // de l'écran, caché aux lecteurs d'écran et inerte.
  #paperHost(layout: PrintLayout | NotPrinting): HTMLElement {
    const copy = this.#sheet.cloneNode(true) as HTMLElement;
    copy.removeAttribute("style");
    copy.removeAttribute("data-print-layout");
    copy.removeAttribute("data-print-pages");
    copy.setAttribute("data-paper", "");
    if (layout) copy.setAttribute("data-print-layout", layout.kind);
    if (layout?.kind === "two-pages") {
      copy.style.setProperty(
        "--socle-sheet-illustration-zone",
        `${layout.illustrationZone}mm`,
      );
    }
    const host = document.createElement("div");
    host.setAttribute("aria-hidden", "true");
    host.inert = true;
    host.style.cssText =
      "position:absolute;top:0;left:-10000px;width:190mm;pointer-events:none";
    host.append(copy);
    document.body.append(host);
    return host;
  }

  // La hauteur de la copie, et la place de son bloc de suivi.
  static #heightsOf(copy: HTMLElement): {
    height: number;
    followUp: { top: number; height: number } | undefined;
  } {
    const followUp = copy.querySelector(".socle-sheet-follow-up");
    const { top, height } = copy.getBoundingClientRect();
    return {
      height: MeasureOnPaperService.#millimetres(height),
      followUp: followUp
        ? MeasureOnPaperService.#blockOf(followUp, top)
        : undefined,
    };
  }

  static #blockOf(
    block: Element,
    sheetTop: number,
  ): { top: number; height: number } {
    const { top, height } = block.getBoundingClientRect();
    return {
      top: MeasureOnPaperService.#millimetres(top - sheetTop),
      height: MeasureOnPaperService.#millimetres(height),
    };
  }

  // Les zones se mesurent sur la copie ; les dessins se lisent sur la feuille
  // affichée, chargés, alors que ceux de la copie se chargent à nouveau.
  #illustrationsOf(copy: HTMLElement): MeasuredIllustration[] {
    const zone = MeasureOnPaperService.#ZONE;
    const drawings = [...this.#sheet.querySelectorAll(zone)].map((area) =>
      area.querySelector("img"),
    );
    return [...copy.querySelectorAll(zone)].map((area, rang) => ({
      zoneWidth: MeasureOnPaperService.#millimetres(area.clientWidth),
      zoneHeight: MeasureOnPaperService.#millimetres(area.clientHeight),
      ratio: MeasureOnPaperService.#ratioOf(drawings[rang]),
    }));
  }

  static #ratioOf(
    drawing: HTMLImageElement | null | undefined,
  ): number | NoDrawing {
    if (!drawing || drawing.hidden || drawing.naturalHeight === 0) return;
    return drawing.naturalWidth / drawing.naturalHeight;
  }

  async #stable(): Promise<void> {
    const drawings = [...this.#sheet.querySelectorAll("img")].map((image) =>
      image.decode?.().catch(() => undefined),
    );
    let timer: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise((resolve) => {
      timer = setTimeout(resolve, MeasureOnPaperService.#STABLE_AFTER_MS);
    });
    await Promise.race([
      Promise.all([document.fonts?.ready, ...drawings]),
      late,
    ]);
    clearTimeout(timer);
  }
}
