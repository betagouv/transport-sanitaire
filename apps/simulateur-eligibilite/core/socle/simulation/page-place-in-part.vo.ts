import type { SimulationModel } from "../model.types.ts";
import type { Page } from "../questionnaire-engine/index.ts";

export class PagePlaceInPart {
  static of(
    core: SimulationModel,
    asked: readonly Page[],
    page: Page,
  ): PagePlaceInPart {
    const parts = [...core.questionnaire, core.complement];
    const part = parts.find(({ pages }) => pages.includes(page));
    if (!part) throw new Error(`La page ${page.id} n'est dans aucune partie.`);
    const posed = asked.filter((each) => part.pages.includes(each));
    return new PagePlaceInPart(
      part.id,
      posed[0] === page,
      posed.at(-1) === page,
    );
  }

  readonly part: string;
  readonly first: boolean;
  readonly last: boolean;

  private constructor(part: string, first: boolean, last: boolean) {
    this.part = part;
    this.first = first;
    this.last = last;
  }
}
