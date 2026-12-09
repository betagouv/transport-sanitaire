import type {
  MeasuredIllustration,
  NoDrawing,
  NoFollowUp,
  NotPrinting,
  PrintLayout,
} from "./print-layout.types";
import { SheetPaginationService } from "./sheet-pagination.service";

export type PaperCopy = {
  copy: HTMLElement;
  height: number;
  followUpTop: number | NoFollowUp;
};

export class MeasureOnPaperService {
  static readonly #PIXELS_PER_MM = 96 / 25.4;

  static readonly #STABLE_AFTER_MS = 2000;

  static readonly #ZONE = ".socle-illustrated-cards__media";

  readonly #sheet: HTMLElement;

  constructor(sheet: HTMLElement) {
    this.#sheet = sheet;
  }

  async whenStable(): Promise<PrintLayout> {
    await this.#stable();
    return this.now();
  }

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

  static #heightsOf(copy: HTMLElement) {
    const followUp = copy.querySelector(".socle-sheet-follow-up");
    const { top, height } = copy.getBoundingClientRect();
    return {
      height: MeasureOnPaperService.#millimetres(height),
      followUp: followUp
        ? MeasureOnPaperService.#blockOf(followUp, top)
        : undefined,
    };
  }

  static #blockOf(block: Element, sheetTop: number) {
    const { top, height } = block.getBoundingClientRect();
    return {
      top: MeasureOnPaperService.#millimetres(top - sheetTop),
      height: MeasureOnPaperService.#millimetres(height),
    };
  }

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
