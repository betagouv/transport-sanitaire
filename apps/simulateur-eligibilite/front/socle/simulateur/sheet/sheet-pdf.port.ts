// Ce que la feuille attend d'un PDF : photographier sa copie en papier, et
// assembler les pages en un PDF. Elle ne sait pas quelles bibliothèques s'en
// chargent (`paper-pdf/paper-pdf.adapter.ts`), ni comment elles se chargent.
// Le seul type qui traverse est `HTMLCanvasElement` : c'est le navigateur, pas
// une bibliothèque.

import type { PageImage } from "./sheet-pdf.types";

export interface SheetPdf {
  /**
   * La photo de `copy`, dessinée par le navigateur avec les CSS de la page, ses
   * polices et ses images, sur du blanc, à une résolution qui garde le texte
   * net à l'impression.
   */
  photograph(copy: HTMLElement): Promise<HTMLCanvasElement>;

  /**
   * Le PDF de `pages`, dans l'ordre : une A4 par page, l'image posée aux marges
   * des gabarits, comme à l'impression. Le PDF est une image : son texte ne se
   * sélectionne pas.
   */
  assemble(pages: readonly PageImage[]): Promise<Blob>;
}
