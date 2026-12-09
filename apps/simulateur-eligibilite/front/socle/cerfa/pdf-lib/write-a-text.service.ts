import { type PDFDocument, type PDFFont, PDFTextField } from "pdf-lib";
import type { StrictLayout } from "../cerfa.types";
import type { Drawing } from "../cerfa-pdf.types";
import { SIZE_STEP } from "../text-sizes.constants";
import { OverflowService } from "./overflow.service";
import { TextFitService } from "./text-fit.service";

export type Text = {
  readonly field: string;
  readonly text: string;
  readonly strict?: StrictLayout;
};

export type WrittenText = {
  readonly overflows: readonly Drawing[];
  readonly size: number | NotPrinted;
};

type NotPrinted = null;

export class WriteATextService {
  static text(
    document: PDFDocument,
    font: PDFFont,
    { field: name, text }: Text,
  ): WrittenText {
    const field = WriteATextService.fieldOf(document, name);
    return (
      writeIfFits(field, font, text) ??
      writeShrunk(field, font, text) ??
      overflowIfNear(document, field, font, text) ??
      writeShrunk(field, font, text, SIZE_STEP) ??
      overflow(document, field, font, text)
    );
  }

  static fieldOf(document: PDFDocument, name: string): PDFTextField {
    const field = document.getForm().getField(name);
    if (!(field instanceof PDFTextField)) {
      throw new Error(`Le champ « ${name} » n'est pas un champ texte.`);
    }
    return field;
  }

  static write(field: PDFTextField, text: string, fontSize: number): void {
    field.setText(text);
    field.setFontSize(fontSize);
    sameSizeOnEveryWidget(field);
  }
}

type NotWritten = undefined;

function writeIfFits(
  field: PDFTextField,
  font: PDFFont,
  text: string,
): WrittenText | NotWritten {
  const size = TextFitService.sizeInField(field, font, text);
  if (size === undefined) return undefined;
  WriteATextService.write(field, text, size);
  return { overflows: [], size };
}

function writeShrunk(
  field: PDFTextField,
  font: PDFFont,
  text: string,
  floor?: number,
): WrittenText | NotWritten {
  const size = TextFitService.sizeToFit(field, font, text, floor);
  if (size === undefined) return undefined;
  field.enableMultiline();
  WriteATextService.write(field, text, size);
  return { overflows: [], size };
}

function overflowIfNear(
  document: PDFDocument,
  field: PDFTextField,
  font: PDFFont,
  text: string,
): WrittenText | NotWritten {
  const widgets = field.acroField.getWidgets();
  const overflows = OverflowService.near(document, widgets, font, text);
  return overflows && drawn(overflows);
}

function overflow(
  document: PDFDocument,
  field: PDFTextField,
  font: PDFFont,
  text: string,
): WrittenText {
  const widgets = field.acroField.getWidgets();
  return drawn(OverflowService.of(document, widgets, font, text));
}

function drawn(overflows: readonly Drawing[]): WrittenText {
  const sizes = overflows.map(({ size }) => size);
  return { overflows, size: sizes.length > 0 ? Math.min(...sizes) : null };
}

function sameSizeOnEveryWidget(field: PDFTextField): void {
  const appearance = field.acroField.getDefaultAppearance();
  if (appearance === undefined) return;
  for (const widget of field.acroField.getWidgets())
    widget.setDefaultAppearance(appearance);
}
