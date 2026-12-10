import {
  type AnsweredQuestionnaire,
  type AnswerProblem,
  type Answers,
  MISSING,
  type Page,
} from "../questionnaire-engine/index.ts";

type Fault = {
  readonly question: string;
  readonly problems: readonly AnswerProblem[];
};

export class PageRefusal extends Error {
  static unlessAnswered(
    reading: AnsweredQuestionnaire,
    page: Page,
    draft: Answers,
  ): void {
    const faults = reading
      .withDraft(page, draft)
      .questionsOn(page)
      .filter((question) => !question.isAnsweredBy(draft[question.id]))
      .map((question) => {
        const problems = question.problemsWith(draft[question.id]);
        const stated = problems.length > 0 ? problems : [MISSING];
        return { question: question.id, problems: stated };
      });
    if (faults.length > 0) throw new PageRefusal(page.id, faults);
  }

  readonly page: string;
  readonly faults: readonly Fault[];

  constructor(page: string, faults: readonly Fault[]) {
    const questions = faults.map(({ question }) => question).join(", ");
    super(`La page ${page} ne se valide pas : ${questions}.`);
    this.name = "PageRefusal";
    this.page = page;
    this.faults = faults;
  }
}
