export class JourDeParis {
  readonly #iso: string;

  private constructor(iso: string) {
    this.#iso = iso;
  }

  static de(instant: Date): JourDeParis {
    const format = new Intl.DateTimeFormat("sv-SE", {
      timeZone: "Europe/Paris",
    });
    return new JourDeParis(format.format(instant));
  }

  static deGrist(secondes: number): JourDeParis {
    return new JourDeParis(
      new Date(secondes * 1000).toISOString().slice(0, 10),
    );
  }

  get enGrist(): number {
    return Date.parse(this.#iso) / 1000;
  }

  get enIso(): string {
    return this.#iso;
  }

  precede(autre: JourDeParis): boolean {
    return this.#iso < autre.#iso;
  }
}
