import type { EventDetails } from "../../../../shared/analytics/analytics-event.types";
import type { PageView } from "./page-view.entity";

export class PhaseBoundaries {
  readonly #displayed = new Set<string>();

  display(view: PageView): EventDetails[] {
    const { phase } = view;
    if (!phase) return [];
    return view.boundaries.flatMap((boundary) => {
      const key = `${phase}:${boundary}:${view.pageId}`;
      if (this.#displayed.has(key)) return [];
      this.#displayed.add(key);
      return [
        {
          type: "phase_boundary_displayed" as const,
          screen: phase,
          boundary,
          page_id: view.pageId,
        },
      ];
    });
  }
}
