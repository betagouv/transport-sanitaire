import { SocleModule } from "../../core/socle";
import { Module } from "../../shared/module.vo";
import { AnalyticsModule } from "./analytics";
import { AppModule } from "./app";
import { CerfaDocumentModule } from "./cerfa";
import { DeveloperToolsModule } from "./developer-tools";
import { QuestionnaireScreenModule } from "./questionnaire";
import { RattachementModule } from "./rattachement";
import { SeedsModule } from "./seeds";
import { ServerApiModule } from "./server-api";
import { SimulateurModule } from "./simulateur";
import { ThemeModule } from "./theme";
import { UiModule } from "./ui";

export class ScreenSocleModule extends Module {
  readonly title = "Socle de l'écran";
  readonly description =
    "De quoi montrer un modèle à l'écran. L'app ouvre sur le rattachement, " +
    "puis monte le simulateur. Le simulateur affiche le questionnaire, puis " +
    "le résultat, puis la feuille à remettre. Le cerfa se génère en PDF. La " +
    "mesure d'audience suit chaque étape. Un modèle y prend de quoi " +
    "composer ses résultats et son cerfa.";
  readonly components = [
    { module: AppModule, role: "monte l'app et choisit le modèle" },
    {
      module: RattachementModule,
      role: "rattache à un établissement et un service",
    },
    { module: SimulateurModule, role: "affiche le parcours" },
    { module: QuestionnaireScreenModule, role: "affiche les questions" },
    { module: CerfaDocumentModule, role: "génère le cerfa en PDF" },
    { module: AnalyticsModule, role: "mesure l'audience, tient le journal" },
    { module: SeedsModule, role: "affiche les seeds" },
    { module: DeveloperToolsModule, role: "aide à déboguer" },
    { module: UiModule, role: "donne les composants communs" },
    { module: ServerApiModule, role: "parle au backend" },
    { module: ThemeModule, role: "suit le thème de la page hôte" },
    { package: "react", role: "type ce qu'un modèle affiche" },
  ];
  readonly uses = [{ module: SocleModule, to: "lit le modèle du métier" }];
}

// L'écran des seeds et son tableau ne sont pas réexportés ici : ils sont
// chargés à la demande, et les réexporter les ramènerait dans le chunk d'entrée.
export {
  type AnalyticsUseCases,
  analyticsUseCases,
  CmsConsent,
  configFromEnv,
  DiscardingAudience,
  loadMatomo,
  MatomoAudience,
  ServerJournal,
} from "./analytics";
export { App, type Models } from "./app";
export {
  type Cerfa,
  CerfaFactory,
  type CerfaUseCases,
  cerfaUseCases,
  PdfLibCerfaAdapter,
  type StrictOptions,
  templateAt,
} from "./cerfa";
export { VERSION_APP } from "./deployed-version";
export { ModelFactory } from "./model.factory";
export type {
  AldIndicator,
  Feedback,
  FirstResult,
  Mode,
  ResultatProps,
  ResultCodes,
  Sheet,
  TransportComposition,
  TypographicFieldId,
} from "./model.types";
export { referentielDuServeur } from "./rattachement";
export { ServerApiClient } from "./server-api";
export {
  PaperPdfAdapter,
  type SheetUseCases,
  sheetUseCases,
} from "./simulateur";
export { ApplyThemeService, HostThemeService } from "./theme";
export {
  Disclosure,
  type IllustratedCard,
  IllustratedCards,
  NumberedCards,
  NumberedSteps,
  Panel,
  SheetFollowUp,
} from "./ui";
