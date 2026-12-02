import { Module } from "../../../shared/module.vo.ts";

export class DecisionEngineModule extends Module {
  readonly title = "Le moteur de décision";
  readonly description =
    "Passe des réponses aux faits, puis des faits aux cibles. Un modèle déclare " +
    "chaque fait une fois, et le catalogue le calcule à sa première lecture " +
    "d'après les réponses validées. Un moteur de règles tire ensuite les cibles " +
    "des faits : c'est la préconisation. Le graphe de décision dit quelles " +
    "règles lient les faits aux cibles. Le moteur est un port, dont publicodes " +
    "est l'adaptateur.";
  readonly components = [
    {
      package: "publicodes",
      role: "évalue les règles",
    },
  ];
}

// L'adaptateur qui calcule les cibles (`publicodes-decision-engine.adapter.ts`)
// reste une porte à part : il importe publicodes, qui ne doit entrer que dans
// le chunk d'un modèle.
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
export { type FaitDeclare, unFait } from "./fait/fait-declare.vo.ts";
export { uneRegle } from "./fait/regle-de-fait.vo.ts";
export { FaitCatalogue } from "./fait-catalogue.service.ts";
