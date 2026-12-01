// Le PDF de la feuille, à partir de ses pages en images : une A4 par page,
// l'image posée aux marges des gabarits, comme à l'impression (@page de
// sheet-viewer-print.css). pdf-lib se charge avec cette pièce, à la demande.

import { PDFDocument } from "pdf-lib";
import type { PageImage } from "../sheet-pdf.types";

export class AssembleThePdfService {
  static readonly #A4 = { width: 210, height: 297 };

  // Les marges des gabarits : 9 mm en haut et en bas, 10 mm sur les côtés.
  static readonly #MARGIN = { top: 9, left: 10 };

  static async assemble(pages: readonly PageImage[]): Promise<Blob> {
    const a4 = AssembleThePdfService.#A4;
    const margin = AssembleThePdfService.#MARGIN;
    const points = AssembleThePdfService.#points;
    const pdf = await PDFDocument.create();
    for (const { jpeg, height } of pages) {
      const image = await pdf.embedJpg(jpeg);
      pdf.addPage([points(a4.width), points(a4.height)]).drawImage(image, {
        x: points(margin.left),
        y: points(a4.height - margin.top - height),
        width: points(a4.width - 2 * margin.left),
        height: points(height),
      });
    }
    // `save` donne une vue typée trop large pour `BlobPart` : on la repasse
    // telle quelle.
    return new Blob([(await pdf.save()) as BlobPart], {
      type: "application/pdf",
    });
  }

  static #points(millimetres: number): number {
    return (millimetres * 72) / 25.4;
  }
}
