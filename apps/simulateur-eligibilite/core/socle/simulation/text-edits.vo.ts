type Texts = Readonly<Record<string, string>>;

export class TextEdits {
  static none(): TextEdits {
    return new TextEdits({}, {});
  }

  readonly drafts: Texts;
  readonly accepted: Texts;

  private constructor(drafts: Texts, accepted: Texts) {
    this.drafts = drafts;
    this.accepted = accepted;
  }

  draft(entry: string, text: string): TextEdits {
    const drafts = { ...this.drafts, [entry]: text.replace(/\r\n?/g, "\n") };
    return new TextEdits(drafts, this.accepted);
  }

  accept(entry: string): TextEdits {
    const text = this.drafts[entry];
    if (text === undefined) return this;
    const { [entry]: _, ...drafts } = this.drafts;
    return new TextEdits(drafts, { ...this.accepted, [entry]: text });
  }
}
