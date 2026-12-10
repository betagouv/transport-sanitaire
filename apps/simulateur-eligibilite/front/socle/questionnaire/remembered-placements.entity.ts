import { Placement } from "./placement.vo";

export class RememberedPlacements {
  readonly #byPage = new Map<string, Placement>();

  of(page: string): Placement {
    return this.#byPage.get(page) ?? Placement.none();
  }

  keep(page: string, placement: Placement): void {
    this.#byPage.set(page, placement);
  }
}
