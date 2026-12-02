import { Module } from "../../shared/module.vo.ts";
import { CerfaModule } from "./cerfa/index.ts";
import { DecisionEngineModule } from "./decision-engine/index.ts";
import { CoreModelFactory } from "./model.factory.ts";
import { QuestionnaireEngineModule } from "./questionnaire-engine/index.ts";
import { RelevanceModule } from "./relevance/index.ts";
import { SimulationModule } from "./simulation/index.ts";

/**
 * @public Aucun fichier ne l'importe : il n'a pas de module parent, et
 * `generer-modules-docs` charge les index par leur chemin.
 */
export class SocleModule extends Module {
  readonly title = "Socle du métier";
  readonly description =
    "De quoi décrire le métier d'un modèle et le faire tourner sans écran. " +
    "Un modèle déclare ses questions, ses faits et ses règles. " +
    "`CoreModelFactory` vérifie cette déclaration. Elle repère aussi les " +
    "questions qui ne changent plus le résultat. Le parcours suit toujours le " +
    "même fil. On lit les réponses. On en calcule les faits. Les règles " +
    "donnent les cibles. Le verrou fige le tout. Le cerfa se remplit avec ce " +
    "qui est figé.";
  readonly components = [
    {
      module: QuestionnaireEngineModule,
      role: "pose les questions, lit les réponses",
    },
    {
      module: DecisionEngineModule,
      role: "calcule les faits, puis les cibles",
    },
    {
      module: RelevanceModule,
      role: "écarte les questions sans effet",
    },
    {
      module: SimulationModule,
      role: "déroule le parcours",
    },
    {
      module: CerfaModule,
      role: "calcule les valeurs du cerfa",
    },
  ];
  readonly uses = [
    {
      from: CoreModelFactory,
      module: QuestionnaireEngineModule,
      to: "vérifie le questionnaire déclaré",
    },
    {
      from: CoreModelFactory,
      module: DecisionEngineModule,
      to: "type les cibles du modèle",
    },
    {
      from: CoreModelFactory,
      module: RelevanceModule,
      to: "calcule la pertinence des questions",
    },
  ];
}

export {
  type CerfaDto,
  CerfaDtoService,
  type CerfaMapping,
} from "./cerfa/index.ts";
// Sans l'adaptateur publicodes du moteur de décision : exporté ici, il
// amènerait publicodes dans le chunk d'entrée.
export {
  Cible,
  type DecisionEngine,
  type DecisionGraphData,
  Fait,
  FaitCatalogue,
  type FaitDeclare,
  uneRegle,
  unFait,
} from "./decision-engine/index.ts";

export { CoreModelFactory } from "./model.factory.ts";
export type { Intent } from "./model.types.ts";
export {
  type AddressData,
  type Answered,
  type AnswerOf,
  type AnswersOf,
  afterLock,
  type Condition,
  type DeclaredPage,
  type GivenAnswer,
  type GivenAnswers,
  LocalDateTime,
  page,
  type QuestionContext,
  QuestionFactory,
  Questionnaire,
  type ReadByObject,
  Reading,
  ReadingFactory,
  type Revisit,
  type Unanswered,
  type ValidatedAnswers,
  type ValueOf,
} from "./questionnaire-engine/index.ts";

export { Relevance } from "./relevance/index.ts";
export type { Seed } from "./simulation/index.ts";
