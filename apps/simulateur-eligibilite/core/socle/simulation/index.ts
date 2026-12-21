import { Module } from "../../../shared/module.vo.ts";
import { DecisionEngineModule } from "../decision-engine/index.ts";
import { QuestionnaireEngineModule } from "../questionnaire-engine/index.ts";

export class SimulationModule extends Module {
  readonly title = "Simulation";
  readonly description =
    "Porte le parcours, de la première page au cerfa. `Simulation` garde tout " +
    "l'état : le modèle, les réponses validées, la page ouverte et l'étape en " +
    "cours. Une action ne modifie jamais la simulation : elle en donne une " +
    "nouvelle. Les actions sont valider une page, reculer, rouvrir une réponse " +
    "et verrouiller. Les textes relus gardent, à chaque retouche, le texte " +
    "composé qu'ils remplacent. Le module établit aussi la préconisation, " +
    "donne ce qu'un résultat lit, et évalue une seed.";
  readonly components = [];
  readonly uses = [
    { module: QuestionnaireEngineModule, to: "pose les questions" },
    { module: DecisionEngineModule, to: "lit les cibles d'une seed" },
  ];
}

export { EstablishAPreconisation } from "./establish-a-preconisation.usecase.ts";
export {
  EvaluateASeed,
  type Seed,
  type SeedEvaluation,
} from "./evaluate-a-seed.usecase.ts";
export { JourneyPosition } from "./journey-position.vo.ts";
export { PageRefusal } from "./page-refusal.error.ts";
export { Preconisation } from "./preconisation.vo.ts";
export {
  ReplayScenario,
  type ScenarioReplay,
} from "./replay-scenario.usecase.ts";
export { ResultContext } from "./result-context.vo.ts";
export { Simulation } from "./simulation.entity.ts";
export { Lock } from "./simulation-stage.vo.ts";
export { TextEdits } from "./text-edits.vo.ts";
