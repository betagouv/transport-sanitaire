import { answersOf, GivenAnswers } from "./answers/given-answers.vo.ts";
import { OpenActions } from "./answers/open-actions.vo.ts";
import { ValidatedAnswers } from "./answers/validated-answers.vo.ts";
import { PageCommitService } from "./page-commit.service.ts";
import type { AskedQuestion } from "./question/asked/question.vo.ts";
import type {
  Answer,
  Answers,
  AnyQuestions,
  Page,
  Question,
  SeenCibles,
  Unanswered,
  Validated,
} from "./question/question.types.ts";
import {
  type AskedPage,
  QuestionWalkService,
} from "./question-walk.service.ts";
import type { Questionnaire } from "./questionnaire.vo.ts";

type Finished = undefined;

export class AnsweredQuestionnaire<
  Questions extends AnyQuestions = AnyQuestions,
> {
  readonly answers: GivenAnswers<Questions>;
  readonly validated: ValidatedAnswers<Questions>;
  readonly #questionnaire: Questionnaire<Questions>;
  readonly #pageCommit: PageCommitService;
  readonly #cibles: SeenCibles | undefined;
  readonly #asked: readonly AskedPage[];
  readonly #complete: boolean;
  readonly #inapplicable: ReadonlySet<string>;

  constructor(
    questionnaire: Questionnaire<Questions>,
    answers: Answers<Questions>,
    cibles: SeenCibles | undefined,
  ) {
    const { relevance } = questionnaire;
    const walk = new QuestionWalkService(questionnaire, { cibles, relevance });
    const { asked, progress } = walk.walk(answers);
    this.answers = new GivenAnswers(answers);
    this.validated = new ValidatedAnswers(
      progress.validated as Validated<Questions>,
    );
    this.#questionnaire = questionnaire;
    this.#pageCommit = new PageCommitService(questionnaire.pages);
    this.#cibles = cibles;
    this.#asked = asked.filter(({ questions }) => questions.length > 0);
    this.#complete = progress.complete;
    this.#inapplicable = progress.inapplicable();
  }

  get inapplicable(): ReadonlySet<string> {
    return this.#inapplicable;
  }

  askedPages(): readonly Page[] {
    return this.#asked.map(({ page }) => page);
  }

  questionsOn(page: Page): readonly AskedQuestion[] {
    return this.#asked.find((read) => read.page === page)?.questions ?? [];
  }

  isComplete(): boolean {
    return this.#complete;
  }

  openPage(): Page {
    const given = answersOf(this.answers);
    const pending = this.#asked.find(({ questions }) =>
      questions.some((question) => !question.isAnsweredBy(given[question.id])),
    );
    const open = pending ?? this.#asked.at(-1);
    if (!open) throw new Error("Ce questionnaire n'affiche aucune page.");
    return open.page;
  }

  pageAfter(page: Page): Page | Finished {
    const pages = this.askedPages();
    return pages[pages.findIndex(({ id }) => id === page.id) + 1];
  }

  commit(page: Page, draft: Answers): Answers {
    const given = answersOf(this.answers);
    const shown = this.withDraft(page, draft);
    const waiting = shown.#waitingOn(page);
    const inputs = Object.fromEntries(shown.#inputsOn(page, draft, waiting));
    const committed = this.#pageCommit.commit(given, page, inputs, waiting);
    const read = this.#questionnaire.readWith(
      committed as Answers<Questions>,
      this.#cibles,
    );
    return read.#applicable();
  }

  answerOn(
    page: Page,
    draft: Answers,
    id: string,
    answer: Answer | Unanswered,
  ): Answers {
    const answered = this.#pageCommit.answerOn(
      page,
      draft,
      id,
      answer,
      answersOf(this.answers),
    );
    return this.#onlyApplicable(page, answered);
  }

  restore(page: Page, draft: Answers): Answers {
    const seeded = {
      ...OpenActions.forPage(answersOf(this.answers), page),
      ...draft,
    };
    const applicable = this.#onlyApplicable(page, seeded);
    const asked = this.withDraft(page, applicable).questionsOn(page);
    const restored = Object.fromEntries(
      Object.entries(applicable).flatMap(([id, answer]) => {
        const question = asked.find((candidate) => candidate.id === id);
        const kept = question ? question.kept(answer) : answer;
        return kept === undefined ? [] : [[id, kept]];
      }),
    );
    const same = JSON.stringify(restored) === JSON.stringify(draft);
    return same ? draft : this.restore(page, restored);
  }

  withDraft(page: Page, draft: Answers): AnsweredQuestionnaire<Questions> {
    const { pages, positions } = this.#questionnaire;
    const rank = pages.indexOf(page);
    const pageOf = (id: string) => {
      const question = OpenActions.questionOf(id) ?? id;
      return positions.of(question)?.page;
    };
    const others = Object.entries(answersOf(this.answers)).filter(
      ([id]) => pageOf(id) !== rank,
    );
    const shown = { ...Object.fromEntries(others), ...draft };
    return this.#questionnaire.readWith(
      shown as Answers<Questions>,
      this.#cibles,
    );
  }

  #onlyApplicable(page: Page, draft: Answers): Answers {
    const { inapplicable } = this.withDraft(page, draft);
    const hidden = page.questions
      .filter(({ id }) => inapplicable.has(id))
      .filter((question) => !isBlank(question, draft[question.id]))
      .map(({ id }) => id);
    if (hidden.length === 0) return draft;
    return this.#pageCommit.forget(page, draft, new Set(hidden));
  }

  #inputsOn(page: Page, draft: Answers, waiting: readonly string[]) {
    const asked = this.questionsOn(page);
    const answers = page.questions
      .filter(({ id }) => !this.#inapplicable.has(id) && !waiting.includes(id))
      .flatMap(({ id }) => {
        const question = asked.find((candidate) => candidate.id === id);
        const answer = question ? question.kept(draft[id]) : draft[id];
        return answer === undefined ? [] : [[id, answer] as const];
      });
    const actions = Object.entries(draft).filter(
      ([id, value]) => value === true && OpenActions.belongsToPage(id, page),
    );
    return [...answers, ...actions];
  }

  #applicable(): Answers {
    return Object.fromEntries(
      Object.entries(answersOf(this.answers)).filter(
        ([id]) => !this.#inapplicable.has(id),
      ),
    );
  }

  #waitingOn(page: Page): readonly string[] {
    const { pages, positions } = this.#questionnaire;
    const rank = pages.findIndex(({ id }) => id === page.id);
    const shown = new Set(this.questionsOn(page).map(({ id }) => id));
    const before = new Set(
      this.#asked
        .filter((read) => pages.indexOf(read.page) < rank)
        .flatMap((read) => read.questions.map(({ id }) => id)),
    );
    return page.questions
      .map(({ id }) => id)
      .filter((id) => !shown.has(id))
      .filter((id) => before.has(id) || positions.hasPlaceAfter(id, rank));
  }
}

function isBlank(question: Question, answer: Answer | Unanswered): boolean {
  return answer === undefined || (question.kind === "checkbox" && !answer);
}
