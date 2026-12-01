// Le PDF de la feuille par `modern-screenshot` (la photo) et `pdf-lib` (le
// PDF). Ce fichier est le point d'entrée du module : il répond au port
// (`../sheet-pdf.port.ts`) et charge ses pièces à la demande. Rien hors du
// module n'importe l'une de ces bibliothèques ni une pièce, et le chunk
// d'entrée n'en porte rien : `tooling/verifier-bundle.ts` le vérifie.

import type { SheetPdf } from "../sheet-pdf.port";
import type { PageImage } from "../sheet-pdf.types";

export class PaperPdfAdapter implements SheetPdf {
  async photograph(copy: HTMLElement): Promise<HTMLCanvasElement> {
    const { PhotographAPageService } = await import(
      "./photograph-a-page.service"
    );
    return PhotographAPageService.photograph(copy);
  }

  async assemble(pages: readonly PageImage[]): Promise<Blob> {
    const { AssembleThePdfService } = await import(
      "./assemble-the-pdf.service"
    );
    return AssembleThePdfService.assemble(pages);
  }
}
