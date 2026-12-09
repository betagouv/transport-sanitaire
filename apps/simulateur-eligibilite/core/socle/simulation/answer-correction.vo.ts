import type {
  AnsweredQuestionnaire,
  Answers,
  Page,
} from "../questionnaire-engine/index.ts";
import { PageOpening, type StageEnds } from "./page-opening.vo.ts";
import type { StagePages } from "./stage-pages.vo.ts";

export class AnswerCorrection {
  readonly origin: Page;
  readonly draft: Answers;
  readonly returnTo: number;

  constructor(origin: Page, draft: Answers, returnTo: number) {
    this.origin = origin;
    this.draft = draft;
    this.returnTo = returnTo;
  }

  resumeOn(
    pages: StagePages,
    reading: AnsweredQuestionnaire,
    declared: readonly Page[],
  ): PageOpening | StageEnds {
    const pending = pages.firstPending();
    const { origin } = this;
    if (pending && declared.indexOf(pending) < declared.indexOf(origin))
      return new PageOpening(pending, this);
    if (pages.includes(origin))
      return new PageOpening(
        origin,
        undefined,
        reading.restore(origin, this.draft),
      );
    return pending && new PageOpening(pending);
  }
}
