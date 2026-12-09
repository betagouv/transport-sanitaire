import type {
  Issue,
  Mode,
  Support,
  TransportComposition,
} from "../../../../shared/analytics/analytics-event.constants";
import type { AnalyticsEvent } from "../../../../shared/analytics/analytics-event.types";
import { isDocumentSupport } from "../../../../shared/analytics/typographic-fields.constants";
import type {
  ShownDocument,
  Typography,
} from "../document/document-version.entity";

export type ShownResult = {
  readonly canComplete: boolean;
  readonly codes: ResultCodes | NoCodes;
};

export type NotApplicableInJournal = null;

export type MissingFactInJournal = null;

export type ResultCodes = {
  readonly issue: Issue | NotApplicableInJournal;
  readonly mode: Mode | NotApplicableInJournal;
  readonly transportComposition: TransportComposition;
  readonly reasonCodes: readonly string[] | MissingFactInJournal;
  readonly support: Support | NotApplicableInJournal;
};

type ReportedResult = ShownResult & {
  readonly codes: ResultCodes & { issue: Issue; support: Support };
};

export type DocumentRequest = "print" | "download";

export type DocumentGesture =
  | `document_${DocumentRequest}_requested`
  | "document_download_succeeded";

type NoCodes = null;

type ResultEvent = Pick<
  AnalyticsEvent,
  | "type"
  | "screen"
  | "revision"
  | "can_complete"
  | "issue"
  | "mode"
  | "transport_composition"
  | "reason_codes"
  | "support"
>;

type DocumentEvent = Pick<
  AnalyticsEvent,
  | "type"
  | "screen"
  | "revision"
  | "document_revision"
  | "document_id"
  | "support"
  | "transport_composition"
  | "mode"
  | "expected_field_ids"
  | "field_measurements"
>;

export class Revision {
  readonly id: string;
  readonly #rank: number;
  readonly #shown: ReportedResult;

  private constructor(rank: number, shown: ReportedResult) {
    this.#rank = rank;
    this.#shown = shown;
    this.id = `r${rank}`;
  }

  static canReport(shown: ShownResult): shown is ReportedResult {
    return shown.codes?.issue != null && shown.codes.support !== null;
  }

  static first(shown: ReportedResult): Revision {
    return new Revision(1, shown);
  }

  next(shown: ReportedResult): Revision {
    return new Revision(this.#rank + 1, shown);
  }

  displayed(): ResultEvent {
    const shown = this.#shown;
    return {
      type: "result_displayed",
      screen: "R2",
      revision: this.id,
      can_complete: shown.canComplete,
      ...fieldsOf(shown.codes),
    };
  }

  get hasADocument(): boolean {
    return isDocumentSupport(this.#shown.codes.support);
  }

  invalidated(screen: AnalyticsEvent["screen"]): ResultEvent {
    return { type: "result_invalidated", screen, revision: this.id };
  }

  documentInvalidated(expected: string): DocumentEvent {
    return {
      type: "document_invalidated",
      screen: "P3",
      revision: this.id,
      document_revision: expected,
    };
  }

  documentDisplayed(document: ShownDocument): DocumentEvent {
    const codes = this.#shown.codes;
    return {
      type: "document_displayed",
      screen: "R3",
      revision: this.id,
      document_revision: document.revisionId,
      document_id: document.id,
      support: codes.support,
      transport_composition: codes.transportComposition,
      ...(codes.mode !== null && { mode: codes.mode }),
    };
  }

  typographyMeasured(
    document: ShownDocument,
    { sizes, unmeasured }: Typography,
  ): DocumentEvent[] {
    const support = this.#shown.codes.support;
    if (!isDocumentSupport(support)) return [];
    const measurements = Object.entries(sizes).map(
      ([field_id, font_size_pt]) => ({ field_id, font_size_pt }),
    );
    return [
      {
        type: "document_typography_measured",
        screen: "R3",
        revision: this.id,
        document_revision: document.revisionId,
        document_id: document.id,
        support,
        expected_field_ids: [...Object.keys(sizes), ...unmeasured],
        field_measurements: measurements,
      },
    ];
  }

  aboutItsDocument(
    type: DocumentGesture,
    document: ShownDocument,
  ): DocumentEvent {
    return {
      type,
      screen: "R3",
      revision: this.id,
      document_revision: document.revisionId,
      document_id: document.id,
    };
  }

  documentFailed(): DocumentEvent {
    return {
      type: "document_generation_failed",
      screen: "R3",
      revision: this.id,
      support: this.#shown.codes.support,
    };
  }
}

function fieldsOf(
  codes: ReportedResult["codes"],
): Omit<ResultEvent, "type" | "screen" | "revision" | "can_complete"> {
  const { issue, mode, transportComposition, reasonCodes, support } = codes;
  return {
    issue,
    support,
    transport_composition: transportComposition,
    ...(mode !== null && { mode }),
    ...(reasonCodes !== null && { reason_codes: [...reasonCodes] }),
  };
}
