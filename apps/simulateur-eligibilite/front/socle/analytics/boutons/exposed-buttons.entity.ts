import type { Screen } from "../../../../shared/analytics/analytics-event.constants";
import type { EventDetails } from "../../../../shared/analytics/analytics-event.types";
import { ButtonExposure } from "./button-exposure.entity";
import { type Button, ButtonPlace, type ExposedOn } from "./button-place.vo";

export type NotShown = null;

export class ExposedButtons {
  readonly #simulationId: string;
  readonly #current = new Map<Button, ButtonExposure>();
  #count = 0;

  constructor(simulationId: string) {
    this.#simulationId = simulationId;
  }

  expose(buttons: readonly Button[], on: ExposedOn): EventDetails[] {
    return buttons.flatMap((button) => {
      const place = ButtonPlace.of(button, on);
      if (!place || this.#current.get(button)?.isAt(place)) return [];
      this.#count += 1;
      const id = `${this.#simulationId}:b${this.#count}`;
      const exposure = new ButtonExposure(id, place);
      this.#current.set(button, exposure);
      return [exposure.exposed()];
    });
  }

  click(button: Button, on: ExposedOn | NotShown): EventDetails[] {
    const exposure = this.#current.get(button);
    const place = on && ButtonPlace.of(button, on);
    return exposure && place && exposure.isAt(place)
      ? [exposure.clicked()]
      : [];
  }

  withdraw(screen?: Screen): void {
    for (const [button, exposure] of this.#current)
      if (!screen || exposure.screen === screen) this.#current.delete(button);
  }
}
