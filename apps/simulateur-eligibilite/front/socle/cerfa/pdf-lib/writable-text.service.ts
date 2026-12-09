import type { PDFFont } from "pdf-lib";

export class WritableTextService {
  static in(font: PDFFont, text: string): string {
    const known = new Set(font.getCharacterSet());
    const writable = (character: string) =>
      [...character].every((c) => known.has(c.codePointAt(0) as number));
    return [...text]
      .map((character) => {
        if (writable(character)) return character;
        const simple = [...character.normalize("NFKD")]
          .filter(writable)
          .join("");
        return simple === "" ? "?" : simple;
      })
      .join("");
  }
}
