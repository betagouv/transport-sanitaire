import { SocleModule } from "../../../core/socle";
import { Module } from "../../../shared/module.vo";
import { RattachementModule } from "../rattachement";
import { ServerApiModule } from "../server-api";

export class AnalyticsModule extends Module {
  readonly title = "Mesure d'audience";
  readonly description =
    "Mesure l'audience et tient le journal des parcours. Chaque événement " +
    "de l'écran a son use case. Les hooks traduisent ce qui se passe à " +
    "l'écran en appels de use case. Les adaptateurs envoient la mesure à " +
    "Matomo et le journal au backend. Le conteneur assemble le tout.";
  readonly components = [
    { package: "react", role: "branche les hooks sur l'écran" },
  ];
  readonly uses = [
    { module: SocleModule, to: "lit la simulation et l'intention" },
    { module: RattachementModule, to: "lit le rattachement de la session" },
    { module: ServerApiModule, to: "envoie le journal au backend" },
  ];
}

export { useAldResultReached } from "./ald-pathway.hook";
export { type AldVerdict, EventName } from "./audience-event.entity";
export type { ButtonTracking } from "./button.hook";
export type { Button } from "./button-place.vo";
export { CmsConsent } from "./cms-consent.adapter";
export { type AnalyticsUseCases, analyticsUseCases } from "./container";
export { DiscardingAudience } from "./discarding-audience.adapter";
export { type DocumentTracking, useDocumentTracking } from "./document.hook";
export { useNewSimulation, useRecordTheJourney } from "./journey.hook";
export {
  configFromEnv,
  loadMatomo,
  MatomoAudience,
} from "./matomo-audience.adapter";
export {
  type QuestionnaireTracking,
  useQuestionnaireTracking,
} from "./questionnaire.hook";
export { useResultTracking } from "./result.hook";
export { useResultScreen } from "./result-screen.hook";
export type { ResultCodes } from "./revision.entity";
export { ServerJournal } from "./server-journal.adapter";
export {
  AnalyticsProvider,
  JourneyProvider,
} from "./use-cases-in-the-tree.hook";
