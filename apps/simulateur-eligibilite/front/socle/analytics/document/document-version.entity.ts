import type { DocumentRevision } from "./document-revision.entity";

export type DocumentContent = {
  readonly file: string;
  readonly dto: unknown;
  readonly typography: Typography;
};

export type Typography = {
  readonly sizes: Readonly<Record<string, number>>;
  readonly unmeasured: readonly string[];
};

export type ShownDocument = Pick<DocumentVersion, "id" | "revisionId">;

export class DocumentVersion {
  readonly id: string;
  readonly revisionId: string;
  readonly #rank: number;
  readonly #revision: DocumentRevision;
  readonly #fingerprint: string;

  private constructor(
    rank: number,
    revision: DocumentRevision,
    content: DocumentContent,
  ) {
    this.#rank = rank;
    this.#revision = revision;
    this.#fingerprint = fingerprintOf(revision, content);
    this.id = `d${rank}`;
    this.revisionId = revision.id;
  }

  static first(
    revision: DocumentRevision,
    content: DocumentContent,
  ): DocumentVersion {
    return new DocumentVersion(1, revision, content);
  }

  of(revision: DocumentRevision): boolean {
    return this.#revision === revision;
  }

  shows(revision: DocumentRevision, content: DocumentContent): boolean {
    return this.#fingerprint === fingerprintOf(revision, content);
  }

  next(revision: DocumentRevision, content: DocumentContent): DocumentVersion {
    return new DocumentVersion(this.#rank + 1, revision, content);
  }
}

function fingerprintOf(
  revision: DocumentRevision,
  content: DocumentContent,
): string {
  return JSON.stringify(
    { revision: revision.id, ...content },
    (_key, value: unknown) =>
      isRecord(value)
        ? Object.fromEntries(
            Object.entries(value).sort(([a], [b]) => a.localeCompare(b)),
          )
        : value,
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
