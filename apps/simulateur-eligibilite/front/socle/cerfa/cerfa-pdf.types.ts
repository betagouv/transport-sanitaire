import type { Position, StrictLayout, StrictMeasure } from "./cerfa.types";

export type PdfBytes = ArrayBuffer | Uint8Array;

export type FieldEntry = { readonly field: string } & (
  | { readonly text: string; readonly strict?: StrictLayout }
  | { readonly checked: string }
);

export type FillOptions = {
  readonly singleLineFields?: readonly string[];
  readonly dateFields?: readonly string[];
  readonly beyondMaxLengthFields?: readonly string[];
};

export type Drawing = {
  readonly text: string;
  readonly at: Position;
  readonly size: number;
  readonly singleLine?: boolean;
};

export type StrictOverflow = {
  readonly field: string;
  readonly maximum: number;
};

export type Filled = {
  readonly pdf: Uint8Array;
  readonly overflows: readonly Drawing[];
  readonly overflowing: readonly StrictOverflow[];
  readonly sizes: ReadonlyMap<string, number>;
};

export type Mark = { readonly field: string; readonly state: string };

export type Drawn = {
  readonly marks?: readonly Mark[];
  readonly drawings?: readonly Drawing[];
  readonly watermark?: string;
};

export type Flattened = {
  readonly pdf: Uint8Array;
  readonly drawnSizes: readonly number[];
};

export type StrictLineMeasure = {
  fitting(text: string): StrictMeasure & { readonly written: string };
};

export type MeasureStrictText = (entry: string, text: string) => StrictMeasure;
