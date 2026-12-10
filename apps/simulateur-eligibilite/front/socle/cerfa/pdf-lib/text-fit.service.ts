import {
  layoutMultilineText,
  layoutSinglelineText,
  type PDFFont,
  type PDFTextField,
  type PDFWidgetAnnotation,
  TextAlignment,
} from "pdf-lib";
import { SIZE_STEP, TEXT_SIZES } from "../text-sizes.constants";

type DoesNotFit = undefined;

export class TextFitService {
  static sizeInField(
    field: PDFTextField,
    font: PDFFont,
    text: string,
  ): number | DoesNotFit {
    if (exceedsMaxLength(field, text)) return undefined;
    return [TEXT_SIZES.target, TEXT_SIZES.reduced].find((fontSize) =>
      fits(field, font, fontSize, text),
    );
  }

  static fitsAtSize(
    field: PDFTextField,
    font: PDFFont,
    text: string,
    fontSize: number,
  ): boolean {
    return !exceedsMaxLength(field, text) && fits(field, font, fontSize, text);
  }

  static sizeToFit(
    field: PDFTextField,
    font: PDFFont,
    text: string,
    floor: number = TEXT_SIZES.floor,
  ): number | DoesNotFit {
    const bounds = innerBounds(field);
    if (exceedsMaxLength(field, text) || !hasArea(bounds)) return undefined;
    for (
      let size = TEXT_SIZES.reduced - SIZE_STEP;
      size >= floor;
      size -= SIZE_STEP
    )
      if (fitsMultiline(text, font, size, bounds)) return size;
    return undefined;
  }

  static sizeOnOneLine(
    text: string,
    width: number,
    font: PDFFont,
    wanted: number,
  ): number {
    for (let size = wanted; size > TEXT_SIZES.floor; size -= SIZE_STEP)
      if (font.widthOfTextAtSize(text, size) <= width) return size;
    return TEXT_SIZES.floor;
  }

  static paddingOf(widget: PDFWidgetAnnotation): number {
    return (widget.getBorderStyle()?.getWidth() ?? 0) + 1;
  }
}

const PDF_LIB_LINE_HEIGHT = 1.2;

type Bounds = {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
};

function exceedsMaxLength(field: PDFTextField, text: string): boolean {
  const maximum = field.getMaxLength();
  return maximum !== undefined && text.length > maximum;
}

function hasArea(bounds: Bounds | NoWidget): bounds is Bounds {
  return bounds !== undefined && bounds.width > 0 && bounds.height > 0;
}

function fits(
  field: PDFTextField,
  font: PDFFont,
  fontSize: number,
  text: string,
): boolean {
  const bounds = innerBounds(field);
  if (!hasArea(bounds)) return text === "";
  if (field.isMultiline()) return fitsMultiline(text, font, fontSize, bounds);
  const options = { alignment: TextAlignment.Left, fontSize, font, bounds };
  return layoutSinglelineText(text, options).line.width <= bounds.width;
}

type NoWidget = undefined;

function innerBounds(field: PDFTextField): Bounds | NoWidget {
  const widget = field.acroField.getWidgets()[0];
  if (!widget) return undefined;
  const rectangle = widget.getRectangle();
  const padding = TextFitService.paddingOf(widget);
  return {
    x: 0,
    y: 0,
    width: rectangle.width - 2 * padding,
    height: rectangle.height - 2 * padding,
  };
}

function fitsMultiline(
  text: string,
  font: PDFFont,
  fontSize: number,
  bounds: Bounds,
): boolean {
  const lineHeight = font.heightAtSize(fontSize) * PDF_LIB_LINE_HEIGHT;
  const lines = Math.floor(bounds.height / lineHeight);
  const room = lines * (bounds.width + font.widthOfTextAtSize(" ", fontSize));
  if (font.widthOfTextAtSize(text, fontSize) > room) return false;
  const layout = layoutMultilineText(text, {
    alignment: TextAlignment.Left,
    fontSize,
    font,
    bounds,
  });
  const fitsHeight = layout.lines.length * layout.lineHeight <= bounds.height;
  return fitsHeight && layout.lines.every((line) => line.width <= bounds.width);
}
