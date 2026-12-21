import { Module } from "../../../shared/module.vo.ts";

export class QuestionnaireEngineModule extends Module {
  readonly title = "Moteur de questionnaire";
  readonly description =
    "Sert à déclarer un questionnaire et à y lire des réponses. Un " +
    "questionnaire est une suite de pages. Une page contient des questions. Lu " +
    "avec des réponses, le questionnaire dit lesquelles sont validées et " +
    "quelles questions restent à poser. Une condition dit quand une question " +
    "se pose. Une réponse possible peut se dévoiler derrière une action de " +
    "l'écran, sous une condition : elle n'est offerte qu'une fois l'action " +
    "ouverte. Une déclaration peut tenir une case par sa sous-question, " +
    "rendre un choix unique effaçable, ou suivre une sous-question sous " +
    "l'identifiant de sa parente. Une sous-question qui tient sa case par " +
    "sa réponse ne se dit pas facultative. Le moteur ne connaît ni les " +
    "faits ni les règles : il déclare ce qu'il en attend, et les autres " +
    "modules le fournissent.";
  readonly components = [];
  readonly uses = [];
}

export type { AnsweredQuestionnaire } from "./answered-questionnaire.vo.ts";
export {
  type Box,
  type Choice,
  type GivenAnswer,
  GivenAnswers,
} from "./answers/given-answers.vo.ts";
export { OpenActions } from "./answers/open-actions.vo.ts";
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
