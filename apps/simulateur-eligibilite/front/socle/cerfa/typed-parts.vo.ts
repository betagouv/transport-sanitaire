import type { TypedText } from "./cerfa.types";

type TypedValues = Readonly<Record<string, string>>;
type NoError = undefined;

export class TypedParts {
  static of(typed: TypedText, values: TypedValues): TypedParts {
    const filled = Object.fromEntries(
      typed.parts.map(({ name }) => [name, values[name] ?? ""]),
    );
    return new TypedParts(typed, filled);
  }

  readonly typed: TypedText;
  readonly values: TypedValues;

  private constructor(typed: TypedText, values: TypedValues) {
    this.typed = typed;
    this.values = values;
  }

  errorOf(name: string): string | NoError {
    const part = this.typed.parts.find((candidate) => candidate.name === name);
    if (part?.missing === undefined) return undefined;
    return this.#empty(name) ? part.missing : undefined;
  }

  get blocked(): boolean {
    return this.typed.parts.some(
      ({ name, missing }) => missing !== undefined && this.#empty(name),
    );
  }

  text(): string {
    return this.typed.writtenAs
      .map((name) => (this.values[name] ?? "").trim())
      .filter((value) => value !== "")
      .join(" ");
  }

  #empty(name: string): boolean {
    return (this.values[name] ?? "").trim() === "";
  }
}
