import type { PDFFont, PDFTextField } from "pdf-lib";
import type { StrictLayout, StrictMeasure } from "../cerfa.types";
import type { StrictLineMeasure } from "../cerfa-pdf.types";
import { TextFitService } from "./text-fit.service";
import { WritableTextService } from "./writable-text.service";
import { WriteATextService } from "./write-a-text.service";

export abstract class StrictMeasurer implements StrictLineMeasure {
  measure(text: string): StrictMeasure {
    const characters = Array.from(text);
    if (this.fits(text))
      return { fits: true, maximum: characters.length + this.#room(text) };
    const prefix = (length: number) => characters.slice(0, length).join("");
    const maximum = largest((length) => this.fits(prefix(length)));
    return { fits: false, maximum: Math.min(maximum, characters.length - 1) };
  }

  fitting(text: string): StrictMeasure & { readonly written: string } {
    const measured = this.measure(text);
    const written = measured.fits
      ? text
      : Array.from(text).slice(0, measured.maximum).join("");
    return { ...measured, written };
  }

  protected abstract fits(text: string): boolean;

  #room(text: string): number {
    return largest((length) => this.fits(text + filler(length)));
  }
}

export class StrictText extends StrictMeasurer {
  readonly #field: PDFTextField;
  readonly #font: PDFFont;
  readonly #layout: StrictLayout;

  constructor(field: PDFTextField, font: PDFFont, layout: StrictLayout) {
    super();
    if (layout.oneLine) field.disableMultiline();
    else field.enableMultiline();
    this.#field = field;
    this.#font = font;
    this.#layout = layout;
  }

  write(text: string): StrictMeasure {
    const { written, ...measured } = this.fitting(text);
    WriteATextService.write(
      this.#field,
      WritableTextService.in(this.#font, written),
      this.#layout.size,
    );
    return measured;
  }

  protected fits(text: string): boolean {
    if (this.#layout.oneLine && BREAK.test(text)) return false;
    const writable = WritableTextService.in(this.#font, text);
    return TextFitService.fitsAtSize(
      this.#field,
      this.#font,
      writable,
      this.#layout.size,
    );
  }
}

export class StrictLine extends StrictMeasurer {
  readonly #font: PDFFont;
  readonly #width: number;
  readonly #size: number;

  constructor(font: PDFFont, width: number, size: number) {
    super();
    this.#font = font;
    this.#width = width;
    this.#size = size;
  }

  protected fits(text: string): boolean {
    if (BREAK.test(text)) return false;
    const writable = WritableTextService.in(this.#font, text);
    return this.#font.widthOfTextAtSize(writable, this.#size) <= this.#width;
  }
}

const BREAK = /[\r\n]/;

function largest(fits: (length: number) => boolean): number {
  let high = 1;
  while (high <= MAX_SEARCH && fits(high)) high *= 2;
  let low = high / 2;
  if (high === 1) return 0;
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2);
    if (fits(middle)) low = middle;
    else high = middle;
  }
  return Math.min(low, MAX_SEARCH);
}

const MAX_SEARCH = 4096;

function filler(length: number): string {
  return Array.from({ length }, (_, index) => (index % 2 ? "e" : " ")).join("");
}
