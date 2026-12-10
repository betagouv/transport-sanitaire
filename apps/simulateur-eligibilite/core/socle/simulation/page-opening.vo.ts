import type {
  AnsweredQuestionnaire,
  Answers,
  Page,
} from "../questionnaire-engine/index.ts";
import type { AnswerCorrection } from "./answer-correction.vo.ts";
import { StagePages } from "./stage-pages.vo.ts";

export type StageEnds = undefined;

type NoDraft = undefined;

export type KeptDraft = { readonly page: Page; readonly draft: Answers };

export class PageOpening {
  readonly page: Page;
  readonly correction: AnswerCorrection | undefined;
  readonly draft: Answers | undefined;

  constructor(page: Page, correction?: AnswerCorrection, draft?: Answers) {
    this.page = page;
    this.correction = correction;
    this.draft = draft;
  }

  next(
    reading: AnsweredQuestionnaire,
    declared: readonly Page[],
  ): PageOpening | StageEnds {
    const { correction } = this;
    if (correction)
      return correction.resumeOn(StagePages.of(reading), reading, declared);
    const following = reading.pageAfter(this.page);
    return following && new PageOpening(following);
  }

  keptDraft(): KeptDraft | NoDraft {
    const { correction, draft, page } = this;
    if (correction) return { page: correction.origin, draft: correction.draft };
    return draft ? { page, draft } : undefined;
  }
}
