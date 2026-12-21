type Texts = Readonly<Record<string, string>>;
type TypedValues = Readonly<Record<string, Texts>>;

type NotTyped = undefined;

export class TextEdits {
  static none(): TextEdits {
    return new TextEdits({}, {}, {});
  }

  readonly drafts: Texts;
  readonly accepted: Texts;
  readonly #typed: TypedValues;

  private constructor(drafts: Texts, accepted: Texts, typed: TypedValues) {
    this.drafts = drafts;
    this.accepted = accepted;
    this.#typed = typed;
  }

  draft(entry: string, text: string): TextEdits {
    const drafts = { ...this.drafts, [entry]: text.replace(/\r\n?/g, "\n") };
    return new TextEdits(drafts, this.accepted, this.#typed);
  }

  accept(entry: string): TextEdits {
    const text = this.drafts[entry];
    if (text === undefined) return this;
    const { [entry]: _, ...drafts } = this.drafts;
    return new TextEdits(
      drafts,
      { ...this.accepted, [entry]: text },
      this.#typed,
    );
  }

  type(entry: string, parts: Texts, text: string): TextEdits {
    const { [entry]: _, ...drafts } = this.drafts;
    return new TextEdits(
      drafts,
      { ...this.accepted, [entry]: text },
      { ...this.#typed, [entry]: parts },
    );
  }

  partsOf(entry: string): Texts | NotTyped {
    return this.#typed[entry];
  }
}
