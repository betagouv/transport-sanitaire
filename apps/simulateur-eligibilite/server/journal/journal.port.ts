import type { JournalEntry } from "./journal-entry.entity.ts";

export type QuarantineReason =
  | "unknown_establishment"
  | "service_outside_establishment";

export type NotInTheJournal = undefined;

export interface Journal {
  find(eventId: string): Promise<JournalEntry | NotInTheJournal>;
  findMeasurement(
    simulationId: string,
    documentId: string,
  ): Promise<JournalEntry | NotInTheJournal>;
  append(entry: JournalEntry): Promise<void>;
  setAside(collision: JournalEntry): Promise<void>;
  quarantine(entry: JournalEntry, reason: QuarantineReason): Promise<void>;
}
