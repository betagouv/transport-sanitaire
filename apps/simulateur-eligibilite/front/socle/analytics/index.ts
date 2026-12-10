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

export type { ButtonTracking } from "./boutons/button.hook";
export type { Button } from "./boutons/button-place.vo";
export { useResultScreen } from "./boutons/result-screen.hook";
export { type AnalyticsUseCases, analyticsUseCases } from "./container";
export {
  type DocumentTracking,
  useDocumentTracking,
} from "./document/document.hook";
export { type AldVerdict, EventName } from "./envoi/audience-event.entity";
export { CmsConsent } from "./envoi/cms-consent.adapter";
export { DiscardingAudience } from "./envoi/discarding-audience.adapter";
export {
  configFromEnv,
  loadMatomo,
  MatomoAudience,
} from "./envoi/matomo-audience.adapter";
export { ServerJournal } from "./envoi/server-journal.adapter";
export {
  type QuestionnaireTracking,
  useQuestionnaireTracking,
} from "./questionnaire/questionnaire.hook";
export { useAldResultReached } from "./resultat/ald-pathway.hook";
export { useResultTracking } from "./resultat/result.hook";
export type {
  MissingFactInJournal,
  NotApplicableInJournal,
  ResultCodes,
} from "./resultat/revision.entity";
export {
  useGoBack,
  useNewSimulation,
  useRecordTheJourney,
} from "./simulation/journey.hook";
export {
  AnalyticsProvider,
  JourneyProvider,
} from "./use-cases-in-the-tree.hook";
