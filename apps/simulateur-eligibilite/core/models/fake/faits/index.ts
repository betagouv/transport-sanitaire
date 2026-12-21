import { Module } from "../../../../shared/module.vo.ts";
import { FaitCatalogue, SocleModule } from "../../../socle/index.ts";
import { accompagnements } from "./accompagnements.fait.ts";
import { boisson } from "./boisson.fait.ts";
import { boissonChoisie } from "./boisson-choisie.fait.ts";
import { citron } from "./citron.fait.ts";
import { lait } from "./lait.fait.ts";
import { FAITS, type Faits } from "./noms.constants.ts";

export class FakeFaitsModule extends Module {
  readonly title = "Faits du modèle de démonstration";
  readonly description =
    "Le catalogue des faits du modèle de démonstration. Un fichier par " +
    "fait. Les faits disent ce qui est commandé, et ce qu'on sait du lait " +
    "et du citron.";
  readonly components = [];
  readonly uses = [
    { module: SocleModule, to: "déclare les faits et lit les réponses" },
  ];
}

export const CATALOGUE_DES_FAITS: FaitCatalogue<Faits> = new FaitCatalogue(
  FAITS,
  [boisson, boissonChoisie, accompagnements, lait, citron],
);
