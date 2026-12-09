import {
  degrees,
  drawObject,
  PDFCheckBox,
  PDFDict,
  PDFDocument,
  PDFName,
  type PDFPage,
  PDFRef,
  type PDFWidgetAnnotation,
  popGraphicsState,
  pushGraphicsState,
  rgb,
  StandardFonts,
  translate,
} from "pdf-lib";
import type { Drawing, Drawn, Flattened, Mark } from "../cerfa-pdf.types";
import { TextFitService } from "./text-fit.service";
import { WidgetPageService } from "./widget-page.service";

export class FlattenTheFormService {
  static readonly LINE_HEIGHT = 1.2;

  static async flatten(
    pdf: Uint8Array,
    { marks = [], drawings = [], watermark }: Drawn = {},
  ): Promise<Flattened> {
    const document = await PDFDocument.load(pdf);
    const stamps = marks.flatMap((mark) => stampsOf(document, mark));
    document.getForm().flatten();
    for (const stamp of stamps) drawStamp(stamp);
    const drawnSizes = await drawTexts(document, drawings);
    if (watermark) await drawWatermark(document, watermark);
    return { pdf: await document.save(), drawnSizes };
  }
}

type Stamp = { page: PDFPage; widget: PDFWidgetAnnotation; appearance: PDFRef };

function stampsOf(document: PDFDocument, { field, state }: Mark): Stamp[] {
  const box = document.getForm().getField(field);
  if (!(box instanceof PDFCheckBox)) {
    throw new Error(`Le champ « ${field} » n'est pas une case à cocher.`);
  }
  const stamps = box.acroField.getWidgets().flatMap((widget) => {
    const normal = widget.getAppearances()?.normal;
    const appearance =
      normal instanceof PDFDict ? normal.get(PDFName.of(state)) : undefined;
    if (!(appearance instanceof PDFRef)) return [];
    return [
      { page: WidgetPageService.of(document, widget), widget, appearance },
    ];
  });
  if (stamps.length === 0) {
    throw new Error(`« ${field} » ne connaît pas l'état « /${state} ».`);
  }
  return stamps;
}

function drawStamp({ page, widget, appearance }: Stamp): void {
  const name = page.node.newXObject("Mark", appearance);
  const { x, y } = widget.getRectangle();
  page.pushOperators(
    pushGraphicsState(),
    translate(x, y),
    drawObject(name),
    popGraphicsState(),
  );
}

async function drawTexts(
  document: PDFDocument,
  drawings: readonly Drawing[],
): Promise<number[]> {
  if (drawings.length === 0) return [];
  const font = await document.embedFont(StandardFonts.Helvetica);
  const pages = document.getPages();
  return drawings.map(({ text, at, size: wanted, singleLine }) => {
    const page = pages[at.page - 1];
    if (!page) throw new Error(`Le gabarit n'a pas de page ${at.page}.`);
    const size = singleLine
      ? TextFitService.sizeOnOneLine(text, at.width, font, wanted)
      : wanted;
    page.drawText(text, {
      x: at.x,
      y: at.y,
      font,
      size,
      maxWidth: at.width,
      lineHeight: size * FlattenTheFormService.LINE_HEIGHT,
    });
    return size;
  });
}

async function drawWatermark(document: PDFDocument, text: string) {
  const font = await document.embedFont(StandardFonts.HelveticaBold);
  const angle = Math.PI / 4;
  for (const page of document.getPages()) {
    const { width, height } = page.getSize();
    const size = Math.min(width, height) / 12;
    const half = font.widthOfTextAtSize(text, size) / 2;
    page.drawText(text, {
      x: width / 2 - half * Math.cos(angle) + (size / 3) * Math.sin(angle),
      y: height / 2 - half * Math.sin(angle) - (size / 3) * Math.cos(angle),
      size,
      font,
      rotate: degrees(45),
      color: rgb(0.5, 0.5, 0.5),
      opacity: 0.35,
    });
  }
}
