import type {
  Answer,
  Answers,
  Page,
  Question,
  Unanswered,
} from "../../../core/socle/questionnaire-engine";

export class DraftAnAnswerService {
  static draftOf(page: Page, answers: Answers): Answers {
    return Object.fromEntries(
      page.questions.flatMap((question) => {
        const answer =
          answers[question.id] ?? DraftAnAnswerService.#unchecked(question);
        return answer === undefined ? [] : [[question.id, answer]];
      }),
    );
  }

  static #unchecked(question: Question): Answer | Unanswered {
    return question.kind === "checkbox" ? false : undefined;
  }
}
