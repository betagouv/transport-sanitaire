import { Module } from "../../../shared/module.vo.ts";
import { QuestionnaireEngineModule } from "../questionnaire-engine/index.ts";

export class DecisionEngineModule extends Module {
  readonly title = "Moteur de décision";
  readonly description =
    "Passe des réponses aux faits, puis des faits aux cibles. Un modèle " +
    "déclare chaque fait une seule fois. Le catalogue calcule un fait la " +
    "première fois qu'on le lit. Les règles donnent ensuite les cibles. " +
    "L'ensemble des cibles est la préconisation. Le graphe de décision montre " +
    "quelles règles relient les faits aux cibles. Un fait à valeurs y a une " +
    "branche par valeur, puis « rien ». Un fait déclaré sans effet se prouve " +
    "par le graphe, en restreignant ses cibles à chaque valeur. Le moteur de " +
    "règles est un port. Publicodes en est l'adaptateur.";
  readonly components = [
    {
      package: "publicodes",
      role: "évalue les règles",
    },
  ];
  readonly uses = [
    { module: QuestionnaireEngineModule, to: "lit les réponses validées" },
  ];
}

export { type AnyCibles, Cible, type CibleValues } from "./cible.vo.ts";
export type { DecisionEngine } from "./decision-engine.port.ts";
export { DecisionDiagram } from "./decision-graph/decision-diagram.service.ts";
export {
  DecisionGraph,
  type DecisionGraphData,
  type FaitValue,
  type RuleValue,
} from "./decision-graph/decision-graph.vo.ts";
export { Fait } from "./fait/fait.vo.ts";
export {
  type FaitDeclare,
  type FaitSansEffet,
  unFait,
  unFaitSansEffet,
} from "./fait/fait-declare.vo.ts";
export { uneRegle } from "./fait/regle-de-fait.vo.ts";
export { FaitCatalogue } from "./fait-catalogue.service.ts";
