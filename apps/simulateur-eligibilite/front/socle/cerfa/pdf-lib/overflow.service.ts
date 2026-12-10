import {
  breakTextIntoLines,
  type PDFDocument,
  type PDFFont,
  type PDFWidgetAnnotation,
} from "pdf-lib";
import type { Drawing } from "../cerfa-pdf.types";
import { SIZE_STEP, TEXT_SIZES } from "../text-sizes.constants";
import { FlattenTheFormService } from "./flatten-the-form.service";
import { TextFitService } from "./text-fit.service";
import { WidgetPageService } from "./widget-page.service";

export class OverflowService {
  static of(
    document: PDFDocument,
    widgets: readonly PDFWidgetAnnotation[],
    font: PDFFont,
    text: string,
    from: number = TEXT_SIZES.reduced,
  ): Drawing[] {
    return widgets.map((widget) => {
      const page = WidgetPageService.of(document, widget);
      const frame = frameOf(widget);
      const size = sizeOnPage(text, frame, font, from);
      return {
        text,
        size,
        at: {
          page: document.getPages().indexOf(page) + 1,
          x: frame.x,
          y: firstBaseline(frame, font, size),
          width: frame.width,
        },
      };
    });
  }

  static near(
    document: PDFDocument,
    widgets: readonly PDFWidgetAnnotation[],
    font: PDFFont,
    text: string,
  ): Drawing[] | TooFar {
    const sizes = widgets.map((widget) => nearSize(widget, font, text));
    if (!sizes.every((size): size is number => size !== undefined))
      return undefined;
    return OverflowService.of(
      document,
      widgets,
      font,
      text,
      Math.min(...sizes),
    );
  }
}
type TooFar = undefined;

const PRINTABLE_MARGIN = 14;

type Frame = { x: number; top: number; width: number; height: number };

function frameOf(widget: PDFWidgetAnnotation): Frame {
  const { x, y, width, height } = widget.getRectangle();
  const padding = TextFitService.paddingOf(widget);
  return {
    x: x + padding,
    top: y + height - padding,
    width: width - 2 * padding,
    height: height - 2 * padding,
  };
}

function nearSize(
  widget: PDFWidgetAnnotation,
  font: PDFFont,
  text: string,
): number | TooFar {
  const frame = frameOf(widget);
  for (
    let size = TEXT_SIZES.reduced;
    size >= TEXT_SIZES.floor;
    size -= SIZE_STEP
  ) {
    const lineHeight = size * FlattenTheFormService.LINE_HEIGHT;
    const height = linesOf(text, frame, font, size).length * lineHeight;
    if (height <= frame.height + lineHeight) return size;
  }
  return undefined;
}

function sizeOnPage(
  text: string,
  frame: Frame,
  font: PDFFont,
  from: number,
): number {
  for (let size = from; size > TEXT_SIZES.floor; size -= SIZE_STEP)
    if (bottomOf(text, frame, font, size) >= PRINTABLE_MARGIN) return size;
  return TEXT_SIZES.floor;
}

function bottomOf(text: string, frame: Frame, font: PDFFont, size: number) {
  const lines = linesOf(text, frame, font, size);
  const descent = font.heightAtSize(size) - ascentOf(font, size);
  const lastBaseline =
    firstBaseline(frame, font, size) -
    (lines.length - 1) * size * FlattenTheFormService.LINE_HEIGHT;
  return lastBaseline - descent;
}

function linesOf(text: string, frame: Frame, font: PDFFont, size: number) {
  return breakTextIntoLines(text, [" "], frame.width, (line) =>
    font.widthOfTextAtSize(line, size),
  );
}

function firstBaseline(frame: Frame, font: PDFFont, size: number): number {
  return frame.top - ascentOf(font, size);
}

function ascentOf(font: PDFFont, size: number): number {
  return font.heightAtSize(size, { descender: false });
}
