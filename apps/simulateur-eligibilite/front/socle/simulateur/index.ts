import { SocleModule } from "../../../core/socle";
import { Module } from "../../../shared/module.vo";
import { AnalyticsModule } from "../analytics";
import { CerfaDocumentModule } from "../cerfa";
import { QuestionnaireScreenModule } from "../questionnaire";
import { UiModule } from "../ui";

export class SimulateurModule extends Module {
  readonly title = "Simulateur";
  readonly description =
    "Affiche le parcours : le questionnaire, le résultat, puis la feuille à " +
    "remettre. Suit l'indicateur de parcours ALD. La feuille se télécharge " +
    "en PDF.";
  readonly components = [
    { package: "modern-screenshot", role: "prend l'image de la feuille" },
    { package: "pdf-lib", role: "met la feuille en PDF" },
    { package: "react", role: "affiche les écrans" },
    { package: "react-dom", role: "rend la feuille hors de l'écran" },
  ];
  readonly uses = [
    { module: SocleModule, to: "déroule la simulation, lit le cerfa" },
    { module: AnalyticsModule, to: "mesure les résultats et les documents" },
    { module: CerfaDocumentModule, to: "génère et télécharge le cerfa" },
    { module: QuestionnaireScreenModule, to: "affiche le questionnaire" },
    { module: UiModule, to: "compose ses boutons" },
  ];
}

export { AldPathwayService } from "./ald-pathway.service";
export { Simulateur } from "./Simulateur";
export { type SheetUseCases, sheetUseCases } from "./sheet/container";
export { PaperPdfAdapter } from "./sheet/paper-pdf/paper-pdf.adapter";
export { SheetViewer } from "./sheet/SheetViewer";
export { SheetUseCasesProvider } from "./sheet/sheet-use-cases-in-the-tree.hook";
