import { OpenActions } from "./answers/open-actions.vo.ts";
import { Address } from "./question/address.vo.ts";
import type { Dependency } from "./question/dependency.vo.ts";
import type {
  Answer,
  Answers,
  Page,
  Unanswered,
} from "./question/question.types.ts";

export class PageCommitService {
  readonly #pages: readonly Page[];

  constructor(pages: readonly Page[]) {
    this.#pages = pages;
  }

  commit(
    answers: Answers,
    page: Page,
    inputs: Answers,
    waiting: readonly string[] = [],
  ): Answers {
    const onThePage = new Set(
      page.questions
        .map((question) => question.id)
        .filter((id) => !waiting.includes(id)),
    );
    const actions = new Set(
      [...Object.keys(answers), ...Object.keys(inputs)].filter((id) =>
        OpenActions.belongsToPage(id, page),
      ),
    );
    const changed = [...onThePage].filter(
      (id) => !sameAnswer(answers[id], inputs[id]),
    );
    const stale = dependentsOf(this.#pages, answers, inputs, changed);
    const kept = Object.entries(answers).filter(
      ([id]) => !onThePage.has(id) && !actions.has(id) && !stale.has(id),
    );
    return { ...Object.fromEntries(kept), ...inputs };
  }

  answerOn(
    page: Page,
    draft: Answers,
    id: string,
    answer: Answer | Unanswered,
  ): Answers {
    const { [id]: _replaced, ...others } = draft;
    const answered =
      answer === undefined ? others : { ...others, [id]: answer };
    if (sameAnswer(draft[id], answer)) return answered;
    const stale = dependentsOf([page], draft, answered, [id]);
    return this.forget(page, answered, stale);
  }

  forget(page: Page, draft: Answers, forgotten: ReadonlySet<string>): Answers {
    const unchecked = page.questions
      .filter((question) => forgotten.has(question.id))
      .filter((question) => question.kind === "checkbox")
      .map((question) => [question.id, false]);
    const kept = Object.entries(draft).filter(([id]) => {
      if (forgotten.has(id)) return false;
      const question = OpenActions.questionOf(id);
      return question === undefined || !forgotten.has(question);
    });
    return Object.fromEntries([...kept, ...unchecked]);
  }
}

function dependentsOf(
  pages: readonly Page[],
  before: Answers,
  after: Answers,
  changed: readonly string[],
): Set<string> {
  const questions = pages.flatMap((page) => page.questions);
  const stale = new Set<string>();
  const seenAfter = (id: string) => (stale.has(id) ? undefined : after[id]);
  const differs = (dependency: Dependency) =>
    !sameAnswer(
      dependency.restrictedToPossibleAnswers(before[dependency.id]),
      dependency.restrictedToPossibleAnswers(seenAfter(dependency.id)),
    );
  let frontier = changed;
  while (frontier.length > 0) {
    const next = questions
      .filter((question) => !stale.has(question.id))
      .filter((question) =>
        question.dependencies.some(
          (d) => frontier.includes(d.id) && differs(d),
        ),
      )
      .map((question) => question.id);
    for (const id of next) stale.add(id);
    frontier = next;
  }
  return stale;
}

function sameAnswer(a: Answer | Unanswered, b: Answer | Unanswered): boolean {
  return JSON.stringify(comparable(a)) === JSON.stringify(comparable(b));
}

function comparable(answer: Answer | Unanswered) {
  const address = Address.of(answer);
  return address
    ? Object.entries(address.toJSON()).sort(([a], [b]) => a.localeCompare(b))
    : answer;
}
