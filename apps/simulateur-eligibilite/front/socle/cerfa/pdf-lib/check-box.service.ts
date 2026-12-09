import { PDFCheckBox, PDFDict, type PDFDocument, PDFName } from "pdf-lib";

export type Box = { readonly field: string; readonly checked: string };

export class CheckBoxService {
  static checkAll(document: PDFDocument, boxes: readonly Box[]): void {
    const form = document.getForm();
    for (const { field, checked } of boxes) check(form, field, checked);
  }
}

type Form = ReturnType<PDFDocument["getForm"]>;

function check(form: Form, name: string, checked: string): void {
  const field = form.getField(name);
  if (!(field instanceof PDFCheckBox)) {
    throw new Error(`Le champ « ${name} » n'est pas une case à cocher.`);
  }
  const state = PDFName.of(checked);
  const widgets = field.acroField.getWidgets();
  const capable = widgets.filter((widget) => {
    const appearances = widget.getAppearances()?.normal;
    return appearances instanceof PDFDict && appearances.has(state);
  });
  if (capable.length === 0) {
    throw new Error(
      `« ${name} » ne connaît pas l'état « /${checked} » : la case resterait vide.`,
    );
  }

  field.acroField.dict.set(PDFName.of("V"), state);
  for (const widget of widgets) {
    const rendersIt = capable.includes(widget);
    widget.dict.set(PDFName.of("AS"), rendersIt ? state : PDFName.of("Off"));
  }
}
