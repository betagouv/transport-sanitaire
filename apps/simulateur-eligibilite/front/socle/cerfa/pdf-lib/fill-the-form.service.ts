import { PDFDocument, type PDFFont, StandardFonts } from "pdf-lib";
import type {
  FieldEntry,
  Filled,
  FillOptions,
  PdfBytes,
} from "../cerfa-pdf.types";
import { BoxAppearancesService } from "./box-appearances.service";
import { type Box, CheckBoxService } from "./check-box.service";
import { FieldDateService } from "./field-date.service";
import { StrictText } from "./strict-text.service";
import { WritableTextService } from "./writable-text.service";
import {
  type Text,
  WriteATextService,
  type WrittenText,
} from "./write-a-text.service";

export class FillTheFormService {
  static async fill(
    template: PdfBytes,
    entries: readonly FieldEntry[],
    {
      singleLineFields = [],
      dateFields = [],
      beyondMaxLengthFields = [],
    }: FillOptions = {},
  ): Promise<Filled> {
    const document = await PDFDocument.load(template);
    BoxAppearancesService.keep(document);
    for (const field of beyondMaxLengthFields)
      WriteATextService.fieldOf(document, field).removeMaxLength();
    CheckBoxService.checkAll(document, entries.filter(isBox));
    const texts = entries
      .filter(isText)
      .map(oneLineIn(singleLineFields))
      .map(asDateIn(document, dateFields));
    const written = await writeTexts(document, texts);
    showValues(document);
    return { pdf: await document.save(), ...written };
  }
}

type Written = Omit<Filled, "pdf">;

function isBox(entry: FieldEntry): entry is Box {
  return "checked" in entry;
}

function isText(entry: FieldEntry): entry is Text {
  return "text" in entry;
}

function oneLineIn(singleLineFields: readonly string[]) {
  return (entry: Text): Text =>
    singleLineFields.includes(entry.field)
      ? { ...entry, text: flatten(entry.text) }
      : entry;
}

function asDateIn(document: PDFDocument, dateFields: readonly string[]) {
  return (entry: Text): Text => {
    if (!dateFields.includes(entry.field)) return entry;
    const boxCount =
      WriteATextService.fieldOf(document, entry.field).getMaxLength() ?? 10;
    return { ...entry, text: FieldDateService.format(entry.text, boxCount) };
  };
}

async function writeTexts(
  document: PDFDocument,
  texts: readonly Text[],
): Promise<Written> {
  const font = await document.embedFont(StandardFonts.Helvetica);
  const written = texts.map((text) => ({
    field: text.field,
    ...writeOne(document, font, text),
  }));
  return {
    overflows: written.flatMap(({ overflows }) => overflows),
    overflowing: written.flatMap(({ field, maximum }) =>
      maximum === undefined ? [] : [{ field, maximum }],
    ),
    sizes: new Map(
      written.flatMap(({ field, size }) =>
        size === null ? [] : [[field, size]],
      ),
    ),
  };
}

function writeOne(
  document: PDFDocument,
  font: PDFFont,
  text: Text,
): WrittenText & { maximum?: number } {
  if (!text.strict)
    return WriteATextService.text(document, font, {
      ...text,
      text: WritableTextService.in(font, text.text),
    });
  const field = WriteATextService.fieldOf(document, text.field);
  const strict = new StrictText(field, font, text.strict);
  const { fits, maximum } = strict.write(text.text);
  const size =
    field.acroField.getWidgets().length > 0 ? text.strict.size : null;
  return { overflows: [], size, ...(fits ? {} : { maximum }) };
}

function showValues(document: PDFDocument): void {
  document.getForm().updateFieldAppearances();
}

function flatten(text: string): string {
  return text
    .replace(/\s*\n+\s*/g, " - ")
    .replace(/\s+/g, " ")
    .trim();
}
