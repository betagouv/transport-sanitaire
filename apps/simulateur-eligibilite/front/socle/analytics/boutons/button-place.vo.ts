import type { ButtonId } from "../../../../shared/analytics/analytics-event.constants";
import type { AnalyticsEvent } from "../../../../shared/analytics/analytics-event.types";
import type { ShownDocument } from "../document/document-version.entity";

export type Button = ButtonId | "feedback";

export type ExposedOn = Pick<AnalyticsEvent, "screen" | "revision"> & {
  readonly view: string;
  readonly sheet: string | NoVersion;
  readonly document: ShownDocument | NoVersion;
};

type NoVersion = null;

export type Placed = Pick<
  AnalyticsEvent,
  | "button_id"
  | "screen"
  | "revision"
  | "artifact_id"
  | "document_revision"
  | "document_id"
>;

type NotOffered = null;

export class ButtonPlace {
  readonly button: Button;
  readonly fields: Placed;
  readonly #view: string;

  private constructor(button: Button, view: string, fields: Placed) {
    this.button = button;
    this.#view = view;
    this.fields = fields;
  }

  static of(button: Button, on: ExposedOn): ButtonPlace | NotOffered {
    const { view, sheet, document, ...place } = on;
    if (button === "feedback") {
      if (!place.revision) return null;
      return new ButtonPlace(button, view, {
        ...place,
        ...(document && {
          document_revision: document.revisionId,
          document_id: document.id,
        }),
      });
    }
    const fields = { button_id: button, ...place };
    if (button.startsWith("patient_sheet_"))
      return sheet
        ? new ButtonPlace(button, view, { ...fields, artifact_id: sheet })
        : null;
    if (!document) return null;
    return new ButtonPlace(button, view, {
      ...fields,
      artifact_id: document.id,
      document_revision: document.revisionId,
      document_id: document.id,
    });
  }

  equals(other: ButtonPlace): boolean {
    return (
      this.#view === other.#view &&
      JSON.stringify(this.fields) === JSON.stringify(other.fields)
    );
  }
}
