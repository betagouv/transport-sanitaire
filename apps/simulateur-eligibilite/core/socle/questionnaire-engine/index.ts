import { Module } from "../../../shared/module.vo.ts";

export class QuestionnaireEngineModule extends Module {
  readonly title = "Le moteur de questionnaire";
  readonly description =
    "Permet de déclarer un questionnaire, ses pages et ses questions, puis d'y " +
    "lire des réponses. Un `Questionnaire` lu avec des réponses donne un " +
    "questionnaire répondu : les réponses validées, et les questions encore à " +
    "poser. Une condition dit quand une question se pose, d'après ce qui a déjà " +
    "été répondu. La pertinence dit quelles questions comptent encore pour le " +
    "résultat.";
  readonly components = [];
}

export type { AnsweredQuestionnaire } from "./answered-questionnaire.vo.ts";
export {
  type Box,
  type Choice,
  type GivenAnswer,
  GivenAnswers,
} from "./answers/given-answers.vo.ts";
export {
  type ValidatedAnswer,
  ValidatedAnswers,
} from "./answers/validated-answers.vo.ts";
export { LocalDateTime } from "./conditions/local-date-time.vo.ts";
export { ReadingFactory } from "./conditions/reading.factory.ts";
export {
  type Condition,
  type Context,
  Reading,
  type ValueOf,
} from "./conditions/reading.vo.ts";
export { Reads } from "./conditions/reads.vo.ts";
export { PageCommitService } from "./page-commit.service.ts";
export {
  Address,
  type AddressData,
  type AddressFieldName,
} from "./question/address.vo.ts";
export type {
  AskedAddress,
  AskedField,
} from "./question/asked/address.vo.ts";
export {
  type AnswerProblem,
  MISSING,
} from "./question/asked/answer-problem.vo.ts";
export type { Revisit, ShownUnder } from "./question/asked/common.vo.ts";
export {
  QuestionContext,
  type SeenAnswers,
} from "./question/asked/context.vo.ts";
export {
  type AskedQuestion,
  askedQuestion,
} from "./question/asked/question.vo.ts";
export {
  afterLock,
  type DeclaredPage,
  page,
} from "./question/declared/page.vo.ts";
export { QuestionFactory } from "./question/declared/question.factory.ts";
export type {
  Answer,
  Answered,
  AnswerOf,
  Answers,
  AnswersOf,
  AnyQuestions,
  Page,
  Question,
  QuestionnairePart,
  ReadByObject,
  SeenCibles,
  Unanswered,
  Validated,
} from "./question/question.types.ts";
export type {
  QuestionRelevance,
  RelevancePlace,
} from "./question-relevance.port.ts";
export { Questionnaire } from "./questionnaire.vo.ts";
