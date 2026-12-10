import type { AnalyticsEvent } from "../../../../shared/analytics/analytics-event.types";
import type { ButtonPlace, Placed } from "./button-place.vo";

type ButtonEvent = Placed & Pick<AnalyticsEvent, "type" | "exposure_id">;

export class ButtonExposure {
  readonly id: string;
  readonly #place: ButtonPlace;

  constructor(id: string, place: ButtonPlace) {
    this.id = id;
    this.#place = place;
  }

  get screen(): AnalyticsEvent["screen"] {
    return this.#place.fields.screen;
  }

  isAt(place: ButtonPlace): boolean {
    return this.#place.equals(place);
  }

  exposed(): ButtonEvent {
    const type = this.#isFeedback() ? "feedback_exposed" : "button_exposed";
    return { type, ...this.#about() };
  }

  clicked(): ButtonEvent {
    const type = this.#isFeedback() ? "feedback_clicked" : "button_clicked";
    return { type, ...this.#about() };
  }

  #isFeedback(): boolean {
    return this.#place.button === "feedback";
  }

  #about(): Placed & Pick<AnalyticsEvent, "exposure_id"> {
    return { ...this.#place.fields, exposure_id: this.id };
  }
}
