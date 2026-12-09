import type { Strict, StrictMeasure } from "./cerfa.types";

export class StrictVerdict {
  readonly valid: boolean;
  readonly message?: string;

  private constructor(valid: boolean, message?: string) {
    this.valid = valid;
    this.message = message;
  }

  static of(
    strict: Strict,
    text: string,
    measured: StrictMeasure,
  ): StrictVerdict {
    if (strict.requiredMessage && text.trim() === "")
      return new StrictVerdict(false, strict.requiredMessage);
    if (!measured.fits)
      return new StrictVerdict(
        false,
        strict.overflowMessage ?? StrictVerdict.#overflowMessage(strict.label),
      );
    return new StrictVerdict(true);
  }

  static #overflowMessage(label: string): string {
    return `Raccourcissez le texte présent dans '${label}' pour pouvoir imprimer ou télécharger le document.`;
  }
}
