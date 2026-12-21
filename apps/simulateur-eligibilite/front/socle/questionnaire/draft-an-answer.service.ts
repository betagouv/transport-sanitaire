import {
  type Answer,
  type Answers,
  type AskedQuestion,
  OpenActions,
  type Page,
  type Question,
  type Unanswered,
} from "../../../core/socle/questionnaire-engine";

export class DraftAnAnswerService {
  static draftOf(page: Page, answers: Answers): Answers {
    return {
      ...OpenActions.forPage(answers, page),
      ...Object.fromEntries(
        page.questions.flatMap((question) => {
          const answer =
            answers[question.id] ?? DraftAnAnswerService.#unchecked(question);
          return answer === undefined ? [] : [[question.id, answer]];
        }),
      ),
    };
  }

  static reveal(
    draft: Answers,
    question: AskedQuestion,
    action: string,
    open: boolean,
  ): Answers {
    const withAction = OpenActions.set(draft, question.id, action, open);
    if (open || question.kind !== "multiple choice") return withAction;
    const hidden = question.revealedPossibleAnswers
      .filter(({ revealedBy }) => revealedBy === action)
      .map(({ value }) => value);
    const answer = withAction[question.id];
    if (!Array.isArray(answer)) return withAction;
    const kept = answer.filter((value) => !hidden.includes(value));
    const { [question.id]: _removed, ...others } = withAction;
    return kept.length > 0 ? { ...others, [question.id]: kept } : others;
  }

  static #unchecked(question: Question): Answer | Unanswered {
    return question.kind === "checkbox" ? false : undefined;
  }
}
