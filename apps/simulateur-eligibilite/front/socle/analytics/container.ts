// L'assemblage des use cases de la mesure d'audience et du journal : un par geste
// de l'écran, branché sur l'audience et le journal que le conteneur du
// navigateur choisit.

import { OpenAResultScreen } from "./boutons/open-a-result-screen.usecase";
import { PressAButton } from "./boutons/press-a-button.usecase";
import { DeliverADownload } from "./document/deliver-a-download.usecase";
import { DisplayADocument } from "./document/display-a-document.usecase";
import { FailADocument } from "./document/fail-a-document.usecase";
import { LaunchADocument } from "./document/launch-a-document.usecase";
import { WithdrawADocument } from "./document/withdraw-a-document.usecase";
import type { Audience } from "./envoi/audience.port";
import type { Journal } from "./envoi/journal.port";
import { AnswerAQuestion } from "./questionnaire/answer-a-question.usecase";
import { CompleteAQuestionnaire } from "./questionnaire/complete-a-questionnaire.usecase";
import { CorrectAnAnswer } from "./questionnaire/correct-an-answer.usecase";
import { LeaveAQuestionnaire } from "./questionnaire/leave-a-questionnaire.usecase";
import { OpenAPage } from "./questionnaire/open-a-page.usecase";
import { PassAStep } from "./questionnaire/pass-a-step.usecase";
import { RevealQuestions } from "./questionnaire/reveal-questions.usecase";
import { StartAQuestionnaire } from "./questionnaire/start-a-questionnaire.usecase";
import { DisplayAResult } from "./resultat/display-a-result.usecase";
import { ReachAnAldResult } from "./resultat/reach-an-ald-result.usecase";
import { CloseASimulation } from "./simulation/close-a-simulation.usecase";
import { SelectAnIntent } from "./simulation/select-an-intent.usecase";
import {
  type Build,
  StartASimulation,
} from "./simulation/start-a-simulation.usecase";

/** Un use case par geste de l'écran, qui parle à l'audience, au journal, ou aux deux. */
export type AnalyticsUseCases = {
  startASimulation: StartASimulation;
  selectAnIntent: SelectAnIntent;
  closeASimulation: CloseASimulation;
  startAQuestionnaire: StartAQuestionnaire;
  openAPage: OpenAPage;
  revealQuestions: RevealQuestions;
  answerAQuestion: AnswerAQuestion;
  passAStep: PassAStep;
  correctAnAnswer: CorrectAnAnswer;
  completeAQuestionnaire: CompleteAQuestionnaire;
  openAResultScreen: OpenAResultScreen;
  displayAResult: DisplayAResult;
  displayADocument: DisplayADocument;
  failADocument: FailADocument;
  withdrawADocument: WithdrawADocument;
  pressAButton: PressAButton;
  launchADocument: LaunchADocument;
  deliverADownload: DeliverADownload;
  leaveAQuestionnaire: LeaveAQuestionnaire;
  reachAnAldResult: ReachAnAldResult;
};

export function analyticsUseCases(
  audience: Audience,
  journal: Journal,
  build: Build,
): AnalyticsUseCases {
  return {
    startASimulation: new StartASimulation(journal, build),
    selectAnIntent: new SelectAnIntent(journal),
    closeASimulation: new CloseASimulation(journal),
    startAQuestionnaire: new StartAQuestionnaire(audience),
    openAPage: new OpenAPage(journal),
    revealQuestions: new RevealQuestions(journal),
    answerAQuestion: new AnswerAQuestion(journal),
    passAStep: new PassAStep(audience, journal),
    correctAnAnswer: new CorrectAnAnswer(journal),
    completeAQuestionnaire: new CompleteAQuestionnaire(audience, journal),
    openAResultScreen: new OpenAResultScreen(),
    displayAResult: new DisplayAResult(journal),
    displayADocument: new DisplayADocument(journal),
    failADocument: new FailADocument(journal),
    withdrawADocument: new WithdrawADocument(),
    pressAButton: new PressAButton(journal),
    launchADocument: new LaunchADocument(journal),
    deliverADownload: new DeliverADownload(journal),
    leaveAQuestionnaire: new LeaveAQuestionnaire(audience),
    reachAnAldResult: new ReachAnAldResult(audience),
  };
}
