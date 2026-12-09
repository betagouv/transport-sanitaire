import type { JournalEntry } from "./journal-entry.entity.ts";

export type Cursor = string;

export type FromTheStart = undefined;

type LastPage = null;

export type JournalPage = { entries: JournalEntry[]; next: Cursor | LastPage };

export interface JournalPages {
  pageAfter(after: Cursor | FromTheStart, size: number): Promise<JournalPage>;
}
