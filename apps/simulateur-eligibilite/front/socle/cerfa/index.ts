import { SocleModule } from "../../../core/socle";
import { Module } from "../../../shared/module.vo";

export class CerfaDocumentModule extends Module {
  readonly title = "Cerfa à l'écran";
  readonly description =
    "Décrit un formulaire cerfa, le relie aux réponses et le génère en PDF. " +
    "Un texte trop long pour sa case se mesure avant la génération, et se " +
    "relit avant le document quand le cerfa le demande. Les champs tapés par " +
    "le prescripteur en fin de complément, comme l'identité du bénéficiaire, " +
    "se saisissent avant le document. Les boutons téléchargent le PDF.";
  readonly components = [
    { package: "pdf-lib", role: "remplit le PDF" },
    { package: "react", role: "affiche l'aperçu et les boutons" },
  ];
  readonly uses = [{ module: SocleModule, to: "lit les valeurs du cerfa" }];
}

export { CerfaDocument } from "./CerfaDocument";
export { CerfaFactory } from "./cerfa.factory";
export type {
  BoundCerfa,
  Cerfa,
  StrictOptions,
  TypedText,
} from "./cerfa.types";
export { CerfaUseCasesProvider } from "./cerfa-use-cases-in-the-tree.hook";
export { type CerfaUseCases, cerfaUseCases } from "./container";
export { useGeneration } from "./downloadable-pdf.hook";
export { GenerationStatus } from "./GenerationStatus";
export {
  type GeneratedCerfa,
  GenerateTheCerfa,
  type Overflowing,
} from "./generate-the-cerfa.usecase";
export { DownloadAPdfService } from "./pdf/download-a-pdf.service";
export {
  PdfActionButton,
  type PdfSignals,
  useShown,
} from "./pdf/PdfActionButton";
export { PdfFileName } from "./pdf/pdf-file-name.vo";
export { PdfLibCerfaAdapter } from "./pdf-lib/pdf-lib-cerfa.adapter";
export { StrictTextReview } from "./StrictTextReview";
export {
  type StrictTextsReview,
  useStrictTextsReview,
} from "./strict-text-review.hook";
export { TypedTextForm } from "./TypedTextForm";
export { templateAt } from "./template.client";
export { useTextCounters } from "./text-counters.hook";
export type { TypedTextsReview } from "./typed-texts.hook";
export { useTypedTexts } from "./typed-texts.hook";
