import { SocleModule } from "../../../core/socle";
import { Module } from "../../../shared/module.vo";
import { QuestionnaireScreenModule } from "../questionnaire";

export class DeveloperToolsModule extends Module {
  readonly title = "Outils de développement";
  readonly description =
    "L'encadré des outils de développement et la trace de debug. Un service " +
    "dit où ils s'ouvrent.";
  readonly components = [
    { package: "react", role: "affiche l'encadré et la trace" },
  ];
  readonly uses = [
    { module: SocleModule, to: "lit les cibles et les réponses validées" },
    {
      module: QuestionnaireScreenModule,
      to: "suit le contrat de la trace de debug",
    },
  ];
}

export { DebugTrace } from "./DebugTrace";
export { DeveloperTools, ToolButton } from "./DeveloperTools";
export { ReplayScenarioButton } from "./ReplayScenarioButton";
export { UnlockService } from "./unlock.service";
