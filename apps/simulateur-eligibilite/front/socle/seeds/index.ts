import { SocleModule } from "../../../core/socle";
import { Module } from "../../../shared/module.vo";
import { UiModule } from "../ui";

export class SeedsModule extends Module {
  readonly title = "Écran des seeds";
  readonly description =
    "Affiche les seeds d'un modèle et leur évaluation. La liste se charge à " +
    "la demande.";
  readonly components = [
    { package: "react", role: "charge la liste à la demande" },
  ];
  readonly uses = [
    { module: SocleModule, to: "évalue les seeds" },
    { module: UiModule, to: "pose le cadre de l'écran" },
  ];
}

export { SeedsScreen } from "./SeedsScreen";
