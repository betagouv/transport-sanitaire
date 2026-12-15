import { SocleModule } from "../../../core/socle";
import { Module } from "../../../shared/module.vo";
import { AnalyticsModule } from "../analytics";
import { UiModule } from "../ui";

export class QuestionnaireScreenModule extends Module {
  readonly title = "Questionnaire à l'écran";
  readonly description =
    "Affiche le formulaire d'une simulation, page par page, et le stepper. " +
    "Écrit les phrases d'un problème de réponse. Garde la position de la " +
    "simulation dans l'adresse de la page.";
  readonly components = [{ package: "react", role: "affiche le formulaire" }];
  readonly uses = [
    { module: SocleModule, to: "lit les questions posées et la simulation" },
    { module: AnalyticsModule, to: "mesure le parcours du questionnaire" },
    { module: UiModule, to: "compose les champs" },
  ];
}

export type { ClosingOf } from "./closing.types";
export { PositionInTheAddressService } from "./position-in-the-address.service";
export { type DebugTraceProps, QuestionnaireForm } from "./QuestionnaireForm";
export { QuestionIdentifiersProvider } from "./question-identifiers.hook";
export { RememberedPlacements } from "./remembered-placements.entity";
export { NextStep, Stepper } from "./Stepper";
export { WordAProblemService } from "./word-a-problem.service";
