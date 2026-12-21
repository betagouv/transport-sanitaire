import type {
  BoxBinding,
  DrawingBinding,
  Position,
  StrictOptions,
  StrictTextBinding,
  TextBinding,
  TypedText,
} from "./cerfa.types";

export class CerfaFactory {
  static text(
    field: string,
    options: Omit<TextBinding, "field"> = {},
  ): TextBinding {
    return { field, ...options };
  }

  static date(field: string): TextBinding {
    return { field, date: true };
  }

  static typedText(
    field: string,
    typed: TypedText,
    options: Omit<TextBinding, "field" | "typed"> = {},
  ): TextBinding {
    return { field, typed, ...options };
  }

  static strictText(
    field: string,
    label: string,
    options: StrictOptions = {},
  ): StrictTextBinding {
    return { field, strict: { label, ...options } };
  }

  static box(field: string, state: string): BoxBinding {
    return { field, state };
  }

  static drawnBox(field: string, state: string): BoxBinding {
    return { field, state, drawn: true };
  }

  static at(...positions: readonly Position[]): DrawingBinding {
    return { positions };
  }

  static onOneLine(drawing: DrawingBinding): DrawingBinding {
    return { ...drawing, singleLine: true };
  }

  static strictDrawing(
    drawing: DrawingBinding,
    label: string,
    options: Omit<StrictOptions, "oneLine"> = {},
  ): DrawingBinding {
    return { ...drawing, strict: { label, ...options, oneLine: true } };
  }
}
