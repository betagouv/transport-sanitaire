export class PdfFileName {
  readonly #root: string;
  readonly #date: Date;

  constructor(root: string, date: Date) {
    this.#root = root;
    this.#date = date;
  }

  get value(): string {
    const day = this.#date.toLocaleDateString("sv-SE", {
      timeZone: "Europe/Paris",
    });
    return `${this.#root}-${day}.pdf`;
  }
}
