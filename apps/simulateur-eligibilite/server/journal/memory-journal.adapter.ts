import type {
  Journal,
  NotInTheJournal,
  QuarantineReason,
} from "./journal.port.ts";
import type { JournalEntry } from "./journal-entry.entity.ts";
import type {
  Cursor,
  FromTheStart,
  JournalPage,
  JournalPages,
} from "./journal-pages.port.ts";
import type {
  StartedSimulation,
  StartedSimulations,
} from "./started-simulations.port.ts";

export class MemoryJournal
  implements Journal, JournalPages, StartedSimulations
{
  readonly collisions: JournalEntry[] = [];
  readonly quarantined: { entry: JournalEntry; reason: QuarantineReason }[] =
    [];
  readonly #entries = new Map<string, JournalEntry>();

  async find(eventId: string): Promise<JournalEntry | NotInTheJournal> {
    return this.#entries.get(eventId);
  }

  async findMeasurement(
    simulationId: string,
    documentId: string,
  ): Promise<JournalEntry | NotInTheJournal> {
    return [...this.#entries.values()].find((entry) =>
      entry.measures(simulationId, documentId),
    );
  }

  async append(entry: JournalEntry): Promise<void> {
    this.#entries.set(entry.eventId, entry);
  }

  async pageAfter(
    after: Cursor | FromTheStart,
    size: number,
  ): Promise<JournalPage> {
    const start = Number(after ?? 0);
    const entries = [...this.#entries.values()].slice(start, start + size);
    const full = entries.length === size;
    return { entries, next: full ? String(start + size) : null };
  }

  async reachingP1(
    establishmentIds: string[],
    environment: string,
  ): Promise<StartedSimulation[]> {
    const entries = [...this.#entries.values()].filter(
      (entry) => entry.environment === environment,
    );
    return entries.flatMap(({ event }) => {
      if (event.type !== "simulation_started" || event.is_test !== false) {
        return [];
      }
      const establishmentId = event.establishment_id;
      if (!establishmentId || !establishmentIds.includes(establishmentId)) {
        return [];
      }
      const startedAt = new Date(event.occurred_at);
      const reachedP1At = firstP1(entries, event.simulation_id, startedAt);
      if (!reachedP1At) return [];
      return [{ establishmentId, startedAt, reachedP1At }];
    });
  }

  async setAside(collision: JournalEntry): Promise<void> {
    this.collisions.push(collision);
  }

  async quarantine(entry: JournalEntry, reason: QuarantineReason) {
    this.quarantined.push({ entry, reason });
  }
}

type NeverReachedP1 = undefined;

function firstP1(
  entries: JournalEntry[],
  simulationId: string,
  startedAt: Date,
): Date | NeverReachedP1 {
  const arrivals = entries
    .map(({ event }) => event)
    .filter(
      (event) =>
        event.simulation_id === simulationId &&
        event.type === "phase_entered" &&
        event.screen === "P1",
    )
    .map((event) => new Date(event.occurred_at).getTime())
    .filter((arrival) => arrival >= startedAt.getTime());
  return arrivals.length > 0 ? new Date(Math.min(...arrivals)) : undefined;
}
