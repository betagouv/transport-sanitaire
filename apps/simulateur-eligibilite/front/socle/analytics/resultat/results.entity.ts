import type { Screen } from "../../../../shared/analytics/analytics-event.constants";
import type { EventDetails } from "../../../../shared/analytics/analytics-event.types";
import type { Button, ExposedOn } from "../boutons/button-place.vo";
import { DocumentRevision } from "../document/document-revision.entity";
import {
  type DocumentContent,
  DocumentVersion,
} from "../document/document-version.entity";
import {
  type DocumentGesture,
  Revision,
  type ShownResult,
} from "./revision.entity";
import { SheetVersion } from "./sheet-version.entity";

type ResultEvent = EventDetails;

export type NoRevision = null;

type NoVersion = null;

export type ShownOn = Pick<ExposedOn, "revision" | "sheet" | "document">;

export class Results {
  #lastRevision: Revision | NoRevision = null;
  #revision: Revision | NoRevision = null;
  #documentRevision: DocumentRevision | NoVersion = null;
  #document: DocumentVersion | NoVersion = null;
  #sheet: SheetVersion | NoVersion = null;

  get current(): Revision | NoRevision {
    return this.#revision;
  }

  display(shown: ShownResult): ResultEvent[] {
    if (this.#revision || !Revision.canReport(shown)) return [];
    const revision = this.#lastRevision?.next(shown) ?? Revision.first(shown);
    this.#revision = revision;
    this.#lastRevision = revision;
    return [revision.displayed()];
  }

  invalidate(screen: Screen): ResultEvent[] {
    const revision = this.#revision;
    if (!revision) return [];
    this.#revision = null;
    return [revision.invalidated(screen)];
  }

  displayDocument(content: DocumentContent): ResultEvent[] {
    const revision = this.#revision;
    if (!revision?.hasADocument) return [];
    const expected = this.#expectedFrom(revision);
    if (this.#document?.shows(expected, content)) return [];
    const document =
      this.#document?.next(expected, content) ??
      DocumentVersion.first(expected, content);
    this.#document = document;
    return [
      revision.documentDisplayed(document),
      ...revision.typographyMeasured(document, content.typography),
    ];
  }

  invalidateTheDocument(): ResultEvent[] {
    const revision = this.#revision;
    const current = this.#documentRevision;
    if (!revision || !current || !this.#documentOf(revision)) return [];
    this.#documentRevision = current.next(revision);
    return [revision.documentInvalidated(this.#documentRevision.id)];
  }

  failADocument(): ResultEvent[] {
    const revision = this.#revision;
    return revision ? [revision.documentFailed()] : [];
  }

  handleTheDocument(gesture: DocumentGesture): ResultEvent[] {
    const revision = this.#revision;
    const document = this.#documentOf(revision);
    return revision && document
      ? [revision.aboutItsDocument(gesture, document)]
      : [];
  }

  shownOn(
    screen: Screen | undefined,
    buttons: readonly Button[],
  ): ShownOn | NoRevision {
    const revision = this.#revision;
    if (!revision) return null;
    if (screen === "R3")
      return {
        revision: revision.id,
        sheet: null,
        document: this.#documentOf(revision),
      };
    const onSheet = buttons.some((button) =>
      button.startsWith("patient_sheet_"),
    );
    const sheet = onSheet ? this.#sheetOf(revision).id : null;
    return { revision: revision.id, sheet, document: null };
  }

  #expectedFrom(revision: Revision): DocumentRevision {
    if (this.#documentRevision?.of(revision)) return this.#documentRevision;
    this.#documentRevision =
      this.#documentRevision?.next(revision) ??
      DocumentRevision.first(revision);
    return this.#documentRevision;
  }

  #documentOf(revision: Revision | NoRevision): DocumentVersion | NoVersion {
    const document = this.#document;
    const expected = this.#documentRevision;
    return revision && expected?.of(revision) && document?.of(expected)
      ? document
      : null;
  }

  #sheetOf(revision: Revision): SheetVersion {
    if (this.#sheet?.of(revision)) return this.#sheet;
    this.#sheet = this.#sheet?.next(revision) ?? SheetVersion.first(revision);
    return this.#sheet;
  }
}
