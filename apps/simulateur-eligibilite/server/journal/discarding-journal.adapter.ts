import type { Journal, NotInTheJournal } from "./journal.port.ts";
import type { JournalPage, JournalPages } from "./journal-pages.port.ts";
import type {
  StartedSimulation,
  StartedSimulations,
} from "./started-simulations.port.ts";

export class DiscardingJournal
  implements Journal, JournalPages, StartedSimulations
{
  async find(): Promise<NotInTheJournal> {
    return undefined;
  }

  async findMeasurement(): Promise<NotInTheJournal> {
    return undefined;
  }

  async append(): Promise<void> {}

  async setAside(): Promise<void> {}

  async quarantine(): Promise<void> {}

  async pageAfter(): Promise<JournalPage> {
    return { entries: [], next: null };
  }

  async reachingP1(): Promise<StartedSimulation[]> {
    return [];
  }
}
