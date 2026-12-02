import { SocleModule } from "../../../core/socle";
import { Module } from "../../../shared/module.vo";
import { AnalyticsModule } from "../analytics";
import { CerfaDocumentModule } from "../cerfa";
import { DeveloperToolsModule } from "../developer-tools";
import { RattachementModule } from "../rattachement";
import { SeedsModule } from "../seeds";
import { SimulateurModule } from "../simulateur";
import { UiModule } from "../ui";

export class AppModule extends Module {
  readonly title = "App";
  readonly description =
    "Monte l'app et choisit le modèle. C'est elle qui compose les autres " +
    "modules de l'écran. Aucun ne la lit.";
  readonly components = [
    { package: "react", role: "monte l'arbre des composants" },
  ];
  readonly uses = [
    { module: SocleModule, to: "lit les réponses et les seeds" },
    { module: AnalyticsModule, to: "fournit la mesure à l'écran" },
    { module: CerfaDocumentModule, to: "fournit les use cases du cerfa" },
    { module: DeveloperToolsModule, to: "ouvre les outils de développement" },
    { module: RattachementModule, to: "ouvre sur le rattachement" },
    { module: SeedsModule, to: "ouvre l'écran des seeds" },
    { module: SimulateurModule, to: "monte le parcours" },
    { module: UiModule, to: "pose le cadre de l'écran" },
  ];
}

export { App } from "./App";
export type { Models } from "./model-choice.hook";
export type { ModelSource } from "./model-loading.hook";
