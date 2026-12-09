import type { AnalyticsEvent } from "../../../../shared/analytics/analytics-event.types";
import { ServerApiClient, ServerApiError } from "../../server-api";
import type { Consent, ConsentSource } from "./consent.port";
import type { Journal } from "./journal.port";

export type ServerJournalOptions = {
  api?: ServerApiClient;
  delays?: number[];
};

export class ServerJournal implements Journal {
  readonly #api: ServerApiClient;
  readonly #delays: number[];
  readonly #chosen: Promise<void>;
  #choice: Consent | undefined;

  constructor(
    consent: ConsentSource,
    { api = new ServerApiClient(), delays = DELAYS }: ServerJournalOptions = {},
  ) {
    this.#api = api;
    this.#delays = delays;
    this.#chosen = new Promise((resolve) =>
      consent.follow((choice) => {
        this.#choice = choice;
        resolve();
      }),
    );
  }

  async record(event: AnalyticsEvent): Promise<void> {
    await this.#chosen;
    if (this.#choice === "refus") return;
    for (const delay of [0, ...this.#delays]) {
      if (delay) await wait(delay);
      if (!(await this.#failsForNow(event))) return;
    }
  }

  async #failsForNow(event: AnalyticsEvent): Promise<boolean> {
    try {
      await this.#api.post(COLLECT, event, { keepalive: true });
      return false;
    } catch (error) {
      return !(error instanceof ServerApiError && refused(error.status));
    }
  }
}

const COLLECT = "/journal/v1/events";

const DELAYS = [500, 1000, 2000, 4000];

const TOO_MANY_REQUESTS = 429;

function refused(status: number): boolean {
  return status < 500 && status !== TOO_MANY_REQUESTS;
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
