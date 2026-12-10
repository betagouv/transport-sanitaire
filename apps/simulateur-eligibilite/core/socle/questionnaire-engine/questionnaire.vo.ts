import { AnsweredQuestionnaire } from "./answered-questionnaire.vo.ts";
import { answersOf, GivenAnswers } from "./answers/given-answers.vo.ts";
import { QuestionPositions } from "./conditions/question-positions.vo.ts";
import { Reads } from "./conditions/reads.vo.ts";
import type {
  Answers,
  AnyQuestions,
  Page,
  QuestionnairePart,
  SeenCibles,
} from "./question/question.types.ts";
import type { QuestionRelevance } from "./question-relevance.port.ts";

export class Questionnaire<Questions extends AnyQuestions = AnyQuestions> {
  readonly pages: readonly Page[];
  readonly relevance?: QuestionRelevance;
  readonly positions: QuestionPositions;

  constructor(pages: readonly Page[], relevance?: QuestionRelevance) {
    this.pages = pages;
    this.positions = new QuestionPositions(pages);
    if (relevance) this.relevance = relevance;
  }

  static pagesOf(parts: readonly QuestionnairePart[]): Page[] {
    return parts.flatMap((part) => part.pages);
  }

  get reads(): Reads {
    const questions = this.pages.flatMap((page) => page.questions);
    return Reads.union(
      ...questions.map(({ id, guardReads }) =>
        Reads.ofQuestion(id).with(guardReads),
      ),
    );
  }

  readWith(
    answers: Answers<Questions> | GivenAnswers<Questions>,
    cibles?: SeenCibles,
  ): AnsweredQuestionnaire<Questions> {
    const given =
      answers instanceof GivenAnswers ? answersOf(answers) : answers;
    return new AnsweredQuestionnaire(this, given, cibles);
  }
}
