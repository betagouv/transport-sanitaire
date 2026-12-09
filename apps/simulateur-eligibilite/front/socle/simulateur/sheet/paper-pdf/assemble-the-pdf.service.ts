import { PDFDocument } from "pdf-lib";
import type { PageImage } from "../sheet-pdf.types";

export class AssembleThePdfService {
  static readonly #A4 = { width: 210, height: 297 };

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
    return new Blob([(await pdf.save()) as BlobPart], {
      type: "application/pdf",
    });
  }

  static #points(millimetres: number): number {
    return (millimetres * 72) / 25.4;
  }
}
