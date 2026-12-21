import { Module } from "../../../shared/module.vo.ts";
import { DecisionEngineModule } from "../decision-engine/index.ts";
import { QuestionnaireEngineModule } from "../questionnaire-engine/index.ts";

export class RelevanceModule extends Module {
  readonly title = "Pertinence";
  readonly description =
    "Dit si une question compte encore. Une question compte si sa réponse " +
    "peut changer le résultat, ou si une question qui reste en dépend. Une " +
    "option compte de la même façon, quand la question demande que seules ses " +
    "options utiles soient proposées (ADR-0044). Le graphe de décision le dit, " +
    "sans dérouler les règles. Une question qui ne compte plus ne se pose pas " +
    "(ADR-0035).";
  readonly components = [];
  readonly uses = [
    { module: QuestionnaireEngineModule, to: "lit les gardes des questions" },
    { module: DecisionEngineModule, to: "lit le graphe des règles" },
  ];
}

export { Relevance } from "./relevance.service.ts";
