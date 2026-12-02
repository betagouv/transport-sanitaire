import { Module } from "../../../shared/module.vo.ts";

export class SimulationModule extends Module {
  readonly title = "La simulation";
  readonly description =
    "Porte le parcours d'une simulation, de la première page au cerfa. " +
    "`Simulation` en est l'agrégat : un modèle, les réponses validées, la page " +
    "ouverte et l'étape où l'on en est. Chaque transition (valider une page, " +
    "reculer, rouvrir une réponse, verrouiller) donne une nouvelle simulation, " +
    "aucune ne change celle d'avant. Autour de l'agrégat : la préconisation que " +
    "des réponses établissent, ce qu'un résultat donne à lire, et l'évaluation " +
    "d'une seed.";
  readonly components = [];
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
export { ResultContext } from "./result-context.vo.ts";
export { Simulation } from "./simulation.entity.ts";
export { Lock } from "./simulation-stage.vo.ts";
export { TextEdits } from "./text-edits.vo.ts";
