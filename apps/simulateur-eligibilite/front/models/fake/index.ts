import { model as core, FakeModule } from "../../../core/models/fake";
import { SocleModule } from "../../../core/socle";
import { Module } from "../../../shared/module.vo";
import { ModelFactory, ScreenSocleModule } from "../../socle";
import { pageDeR2 } from "./r2";
import { R3 } from "./r3";

/**
 * @public Aucun fichier ne l'importe : il n'a pas de module parent, et
 * `generer-modules-docs` charge les index par leur chemin.
 */
export class FakeScreenModule extends Module {
  readonly title = "Écran du modèle de démonstration";
  readonly description =
    "Ce que le modèle de démonstration montre : son résultat et son bon de " +
    "commande. Chaque capacité du socle de l'écran s'y voit.";
  readonly components = [{ package: "react", role: "affiche ses résultats" }];
  readonly uses = [
    { module: FakeModule, to: "lit ce que disent R2 et R3" },
    { module: SocleModule, to: "lit les valeurs des cibles" },
    { module: ScreenSocleModule, to: "compose ses résultats et son cerfa" },
  ];
}

export const model = ModelFactory.define({
  core,
  version: "1.0.0",
  result: { title: "Résultat", content: pageDeR2 },
  cerfa: {
    places: R3.endroits,
    Resultat: R3.Page,
    printLabel: "Imprimer le bon de commande",
    downloadLabel: "Télécharger le bon de commande",
  },
  feedback: {
    url: "https://example.com/avis",
    label: "Donnez votre avis sur cette démonstration",
  },
});
