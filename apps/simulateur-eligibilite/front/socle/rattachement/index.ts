import { Module } from "../../../shared/module.vo";
import { ServerApiModule } from "../server-api";
import { UiModule } from "../ui";

export class RattachementModule extends Module {
  readonly title = "Rattachement";
  readonly description =
    "L'écran-porte de l'app. Il demande l'établissement et le service, sans " +
    "identifier la personne. Le rattachement se garde le temps de la " +
    "session.";
  readonly components = [{ package: "react", role: "affiche l'écran-porte" }];
  readonly uses = [
    { module: ServerApiModule, to: "lit les structures auprès du backend" },
    { module: UiModule, to: "compose ses champs" },
  ];
}

export { RattachementScreen } from "./RattachementScreen";
export { RattachementSessionService } from "./rattachement-session.service";
export { referentielDuServeur } from "./referentiel.adapter";
export type { Structure } from "./structures.service";
