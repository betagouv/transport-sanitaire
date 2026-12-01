// La feuille à remettre en PDF, préparée dans le navigateur sur la feuille
// affichée. Elle se mesure comme pour l'impression (`measure-on-paper.service.ts`) ; sa
// copie en papier, à la mise en page retenue, est photographiée par le PDF
// (`sheet-pdf.port.ts`), puis coupée là où l'impression coupe les pages
// (`sheet-pagination.service.ts`). Chaque tranche va sur une A4, que le PDF
// assemble.
//
// Ce fichier garde la règle de la feuille : l'ordre des opérations, et la
// coupe en pages. Le PDF, lui, exécute : il ne décide de rien.

import { MeasureOnPaperService } from "./measure-on-paper.service";
import type { PageSlice } from "./print-layout.types";
import { SheetPaginationService } from "./sheet-pagination.service";
import type { SheetPdf } from "./sheet-pdf.port";
import type { PageImage } from "./sheet-pdf.types";

export class MakeTheSheetPdf {
  readonly #pdf: SheetPdf;

  constructor(pdf: SheetPdf) {
    this.#pdf = pdf;
  }

  async execute(sheet: HTMLElement): Promise<Blob> {
    const onPaper = new MeasureOnPaperService(sheet);
    const layout = await onPaper.whenStable();
    return onPaper.onCopy(layout, async (paper) => {
      const slices = SheetPaginationService.pageSlicesOf(layout, paper);
      // Une feuille sans hauteur donnerait un PDF blanc : c'est un échec.
      if (slices.length === 0) throw new Error("La feuille ne se mesure pas.");
      const photo = await this.#pdf.photograph(paper.copy);
      return this.#pdf.assemble(
        await Promise.all(slices.map((s) => MakeTheSheetPdf.#cut(photo, s))),
      );
    });
  }

  static readonly #JPEG_QUALITY = 0.92;

  // La largeur de la photo, en millimètres : celle de la copie en papier.
  static readonly #PAPER_WIDTH = 190;

  // La tranche `slice` de la photo, en JPEG.
  static async #cut(
    photo: HTMLCanvasElement,
    slice: PageSlice,
  ): Promise<PageImage> {
    const perMm = photo.width / MakeTheSheetPdf.#PAPER_WIDTH;
    const top = Math.round(slice.top * perMm);
    const height = Math.min(
      Math.round(slice.height * perMm),
      photo.height - top,
    );
    const page = document.createElement("canvas");
    page.width = photo.width;
    page.height = height;
    const context = page.getContext("2d");
    if (!context) throw new Error("Le navigateur ne dessine pas la page.");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, page.width, height);
    context.drawImage(photo, 0, -top);
    return {
      jpeg: await MakeTheSheetPdf.#jpegOf(page),
      height: height / perMm,
    };
  }

  static async #jpegOf(page: HTMLCanvasElement): Promise<Uint8Array> {
    const blob = await new Promise<Blob | null>((resolve) =>
      page.toBlob(resolve, "image/jpeg", MakeTheSheetPdf.#JPEG_QUALITY),
    );
    if (!blob) throw new Error("Le navigateur n'encode pas la page.");
    return new Uint8Array(await blob.arrayBuffer());
  }
}
