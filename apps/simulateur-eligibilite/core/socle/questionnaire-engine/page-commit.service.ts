import { OpenActions } from "./answers/open-actions.vo.ts";
import { ValidatedAnswers } from "./answers/validated-answers.vo.ts";
import type { Condition } from "./conditions/reading.vo.ts";
import { Address } from "./question/address.vo.ts";
import type { Dependency } from "./question/dependency.vo.ts";
import type {
  Answer,
  AnswerSwap,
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
    const base = Object.fromEntries(kept);
    const swaps = triggeredSwaps(
      this.#pages,
      answers,
      {
        ...answers,
        ...inputs,
      },
      changed,
    );
    moveOutside(swaps, base, answers, onThePage);
    return { ...base, ...inputs };
  }

  answerOn(
    page: Page,
    draft: Answers,
    id: string,
    answer: Answer | Unanswered,
    base: Answers = {},
  ): Answers {
    const combined = { ...base, ...draft };
    const { [id]: _replaced, ...others } = draft;
    const answered =
      answer === undefined ? others : { ...others, [id]: answer };
    if (sameAnswer(combined[id], answer)) return answered;
    const stale = dependentsOf([page], draft, answered, [id]);
    const forgotten = this.forget(page, answered, stale);
    if (combined[id] === undefined || answer === undefined) return forgotten;
    const swaps = triggeredSwaps(
      this.#pages,
      combined,
      {
        ...base,
        ...forgotten,
      },
      [id],
    );
    return moveOnPage(page, forgotten, combined, swaps);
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

function triggeredSwaps(
  pages: readonly Page[],
  before: Answers,
  after: Answers,
  changed: readonly string[],
): readonly AnswerSwap[] {
  return pages
    .flatMap((page) => page.answerSwaps)
    .filter((swap) => changed.includes(swap.trigger))
    .filter(
      (swap) =>
        before[swap.trigger] !== undefined &&
        after[swap.trigger] !== undefined &&
        !sameAnswer(before[swap.trigger], after[swap.trigger]),
    )
    .filter((swap) => conditionIn(swap.condition, after));
}

function conditionIn(condition: Condition, answers: Answers): boolean {
  const validated = Object.fromEntries(
    Object.entries(answers).map(([id, answer]) => [id, { answer }]),
  );
  return condition.in({
    answer: new ValidatedAnswers(validated).reading(),
    fait: horsEchange("un fait"),
    cible: horsEchange("une cible"),
    cibleAssuming: horsEchange("une cible supposée"),
    today: horsEchange("la date"),
  });
}

function horsEchange(nom: string): () => never {
  return () => {
    throw new Error(`Un échange de réponses ne lit pas ${nom}.`);
  };
}

function moveOnPage(
  page: Page,
  draft: Answers,
  before: Answers,
  swaps: readonly AnswerSwap[],
): Answers {
  const ids = new Set(page.questions.map(({ id }) => id));
  let moved = { ...draft };
  for (const swap of swaps) {
    for (const [a, b] of swap.pairs) {
      if (ids.has(a)) moved = putOrForget(moved, a, before[b]);
      if (ids.has(b)) moved = putOrForget(moved, b, before[a]);
    }
  }
  return moved;
}

function moveOutside(
  swaps: readonly AnswerSwap[],
  target: Record<string, Answer | Unanswered>,
  before: Answers,
  onPage: ReadonlySet<string>,
): void {
  for (const swap of swaps) {
    for (const [a, b] of swap.pairs) {
      if (!onPage.has(a)) putOrDelete(target, a, before[b]);
      if (!onPage.has(b)) putOrDelete(target, b, before[a]);
    }
  }
}

function putOrForget(
  answers: Answers,
  id: string,
  value: Answer | Unanswered,
): Answers {
  if (value !== undefined) return { ...answers, [id]: value };
  const { [id]: _removed, ...rest } = answers;
  return rest;
}

function putOrDelete(
  target: Record<string, Answer | Unanswered>,
  id: string,
  value: Answer | Unanswered,
): void {
  if (value === undefined) delete target[id];
  else target[id] = value;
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
