import type { PDFDocument, PDFPage, PDFWidgetAnnotation } from "pdf-lib";

export class WidgetPageService {
  static of(document: PDFDocument, widget: PDFWidgetAnnotation): PDFPage {
    const ref = document.context.getObjectRef(widget.dict);
    const page = document
      .getPages()
      .find(
        (candidate) =>
          candidate.ref === widget.P() ||
          (ref !== undefined &&
            (candidate.node.Annots()?.indexOf(ref) ?? -1) !== -1),
      );
    if (!page) throw new Error("Un champ n'est sur aucune page.");
    return page;
  }
}
