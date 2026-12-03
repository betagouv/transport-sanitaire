import {
  model as core,
  EligibiliteModule,
} from "../../../core/models/eligibilite";
import VERSION from "../../../core/models/eligibilite/rules/VERSION?raw";
import { SocleModule } from "../../../core/socle";
import { Module } from "../../../shared/module.vo";
import { ModelFactory, ScreenSocleModule } from "../../socle";
import { AVIS } from "./avis";
import { CODES_DU_RESULTAT } from "./codes-du-resultat";
import { INDICATEUR_ALD } from "./indicateur-ald";
import { pageDeR2 } from "./r2/r2";
import { R3 } from "./r3/r3";

/**
 * @public Aucun fichier ne l'importe : il n'a pas de module parent, et
 * `generer-modules-docs` charge les index par leur chemin.
 */
export class EligibiliteScreenModule extends Module {
  readonly title = "Écran du modèle de l'éditeur";
  readonly description =
    "Ce que le modèle de l'éditeur montre. Le métier dit ce qu'il y a à " +
    "lire. Ce module l'affiche : le résultat R2, les documents de R3, " +
    "l'invitation à donner son avis et l'indicateur de parcours ALD. Il " +
    "donne aussi les codes de R2 au journal.";
  readonly components = [
    { package: "react", role: "type ce que ses composants affichent" },
  ];
  readonly uses = [
    { module: EligibiliteModule, to: "lit ce que disent R2 et R3" },
    { module: SocleModule, to: "lit les cibles" },
    { module: ScreenSocleModule, to: "compose ses résultats et son cerfa" },
  ];
}

export const model = ModelFactory.define({
  core,
  // Celle que l'intégration d'une livraison écrit : rien d'autre à monter.
  version: VERSION.trim(),
  result: { title: "Résultat de l’éligibilité", content: pageDeR2 },
  cerfa: {
    places: R3.endroits,
    Resultat: R3.Page,
    // `printLabel` et `downloadLabel` de `CONTRAT_RENDU_DOCUMENTAIRE.json`.
    printLabel: "Imprimer",
    downloadLabel: "Télécharger",
  },
  feedback: AVIS,
  aldIndicator: INDICATEUR_ALD,
  resultCodes: CODES_DU_RESULTAT,
});
