import type { Journal } from "./journal.port.ts";
import { type Build, JournalEntry } from "./journal-entry.entity.ts";

export class CheckAlive {
  readonly #journal: Journal;
  readonly #build: Build;
  readonly #environment: string;

  constructor(journal: Journal, build: Build, environment: string) {
    this.#journal = journal;
    this.#build = build;
    this.#environment = environment;
  }

  async execute(now: Date): Promise<boolean> {
    const lastHour = new Date(now.getTime() - HOUR);
    return (await this.#writtenAt(now)) || (await this.#writtenAt(lastHour));
  }

  async #writtenAt(hour: Date): Promise<boolean> {
    const entry = JournalEntry.alive(hour, this.#build, this.#environment);
    return (await this.#journal.find(entry.eventId)) !== undefined;
  }
}

const HOUR = 60 * 60 * 1000;
