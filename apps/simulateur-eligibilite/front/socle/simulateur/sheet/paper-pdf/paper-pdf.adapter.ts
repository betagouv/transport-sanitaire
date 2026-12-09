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
