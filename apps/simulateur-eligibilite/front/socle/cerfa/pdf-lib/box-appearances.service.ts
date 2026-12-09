import { PDFCheckBox, PDFDict, type PDFDocument, PDFName } from "pdf-lib";

export class BoxAppearancesService {
  static keep(document: PDFDocument): void {
    const off = PDFName.of("Off");
    for (const field of document.getForm().getFields()) {
      if (!(field instanceof PDFCheckBox)) continue;
      for (const widget of field.acroField.getWidgets()) {
        const normal = widget.getAppearances()?.normal;
        if (!(normal instanceof PDFDict) || normal.has(off)) continue;
        const { width, height } = widget.getRectangle();
        const empty = document.context.formXObject([], {
          BBox: [0, 0, width, height],
        });
        normal.set(off, document.context.register(empty));
      }
    }
  }
}
