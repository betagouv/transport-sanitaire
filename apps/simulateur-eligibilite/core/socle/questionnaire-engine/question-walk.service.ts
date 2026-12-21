import { GivenAnswers } from "./answers/given-answers.vo.ts";
import { ValidatedAnswers } from "./answers/validated-answers.vo.ts";
import { GuardPlace } from "./conditions/guard-place.vo.ts";
import type { QuestionPositions } from "./conditions/question-positions.vo.ts";
import type { SeenAnswers } from "./question/asked/context.vo.ts";
import type { AskedQuestion } from "./question/asked/question.vo.ts";
import type {
  Answers,
  NotAsked,
  Page,
  Question,
  SeenCibles,
} from "./question/question.types.ts";
import type { QuestionRelevance } from "./question-relevance.port.ts";
import { WalkProgress } from "./walk-progress.vo.ts";

export type AskedPage = {
  readonly page: Page;
  readonly questions: readonly AskedQuestion[];
};

type Walk = {
  readonly asked: readonly AskedPage[];
  readonly progress: WalkProgress;
};

export class QuestionWalkService {
  readonly #pages: readonly Page[];
  readonly #positions: QuestionPositions;
  readonly #cibles?: SeenCibles;
  readonly #relevance?: QuestionRelevance;

  constructor(
    questionnaire: { pages: readonly Page[]; positions: QuestionPositions },
    {
      cibles,
      relevance,
    }: { cibles?: SeenCibles; relevance?: QuestionRelevance } = {},
  ) {
    this.#pages = questionnaire.pages;
    this.#positions = questionnaire.positions;
    this.#cibles = cibles;
    this.#relevance = relevance;
  }

  walk(answers: Answers): Walk {
    let progress = WalkProgress.start();
    const asked: AskedPage[] = [];
    for (const [rank, page] of this.#pages.entries()) {
      const context = this.#contextOf(page, rank, answers);
      const read = askPage(page, context, progress);
      asked.push({ page, questions: read.questions });
      progress = read.progress;
    }
    return { asked, progress };
  }

  #contextOf(page: Page, rank: number, answers: Answers): Context {
    return {
      answers,
      earlier: answersUpTo(this.#positions, rank, answers),
      cibles: page.afterLock ? this.#cibles : undefined,
      positions: this.#positions,
      rank,
      relevance: this.#relevance,
    };
  }
}

type Context = {
  readonly answers: Answers;
  readonly earlier: Answers;
  readonly cibles?: SeenCibles;
  readonly positions: QuestionPositions;
  readonly rank: number;
  readonly relevance?: QuestionRelevance;
};

function askPage(page: Page, context: Context, start: WalkProgress) {
  const nothingPendingBefore = start.complete;
  let progress = start;
  const questions: AskedQuestion[] = [];
  for (const [index, declared] of page.questions.entries()) {
    if (declared.isLaterPlace && progress.askedBefore(declared.id)) continue;
    const place = new GuardPlace({
      id: declared.id,
      at: { page: context.rank, index },
      positions: context.positions,
      onPage: new Map(questions.map((asked) => [asked.id, asked])),
      validated: progress.validated,
      answers: context.answers,
    });
    const asked = askQuestion(declared, context, place);
    const question = asked
      ? filterOptions(asked, declared, context, progress)
      : undefined;
    if (
      !question ||
      !asksItsOptions(declared, question) ||
      !matters(declared, context, progress)
    ) {
      const ruledOut = nothingPendingBefore && !question;
      progress = progress.notAsked(declared.id, { ruledOut });
      continue;
    }
    questions.push(question);
    progress = progress.asked(question, context.answers[question.id]);
  }
  return { questions, progress };
}

function askQuestion(
  declared: Question,
  { answers, earlier, cibles }: Context,
  place: GuardPlace,
): AskedQuestion | NotAsked {
  const read = new ValidatedAnswers(place.validated);
  const seenWith = (given: Answers, own: boolean): SeenAnswers => ({
    answers: new GivenAnswers(given),
    cibles,
    validated: read,
    answer: place.reading({ own }),
  });
  return declared.askedIn(seenWith(answers, false), seenWith(earlier, true));
}

function matters(
  declared: Question,
  { relevance, cibles }: Context,
  { validated, pending }: WalkProgress,
): boolean {
  return relevance?.matters(declared, { validated, pending, cibles }) ?? true;
}

function filterOptions(
  question: AskedQuestion,
  declared: Question,
  { answers, relevance, cibles }: Context,
  { validated, pending }: WalkProgress,
): AskedQuestion {
  if (
    !declared.filtersOptions ||
    !relevance ||
    question.kind !== "multiple choice"
  )
    return question;
  const place = { validated, pending, cibles };
  const answer = answers[declared.id];
  const checked = (value: string) =>
    Array.isArray(answer) && answer.includes(value);
  const keep = (value: string) =>
    checked(value) || relevance.optionMatters(declared, value, place);
  const possibleAnswers = question.possibleAnswers.filter(({ value }) =>
    keep(value),
  );
  return question.filtered({
    possibleAnswers,
    revealedPossibleAnswers: question.revealedPossibleAnswers.filter(
      ({ value }) => keep(value),
    ),
    exclusivePossibleAnswer:
      possibleAnswers.length > 0 ? question.exclusivePossibleAnswer : undefined,
  });
}

function asksItsOptions(declared: Question, question: AskedQuestion): boolean {
  return (
    !declared.filtersOptions ||
    question.kind !== "multiple choice" ||
    question.possibleAnswers.length > 0
  );
}

function answersUpTo(
  positions: QuestionPositions,
  rank: number,
  answers: Answers,
): Answers {
  return Object.fromEntries(
    Object.entries(answers).filter(
      ([id]) => (positions.of(id)?.page ?? rank) <= rank,
    ),
  );
}
