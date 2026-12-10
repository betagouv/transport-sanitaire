import type { PageImage } from "./sheet-pdf.types";

export interface SheetPdf {
  photograph(copy: HTMLElement): Promise<HTMLCanvasElement>;

  assemble(pages: readonly PageImage[]): Promise<Blob>;
}
