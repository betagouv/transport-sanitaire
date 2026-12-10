import type { BonDeCommande } from "../../../core/models/fake/r3/bon-de-commande.types";
import { type Cerfa, CerfaFactory, templateAt } from "../../socle";
import gabarit from "./bon-de-commande.pdf?url";

const { at, drawnBox, strictText, text } = CerfaFactory;

export const BON_DE_COMMANDE: Cerfa<BonDeCommande> = {
  template: templateAt(gabarit),
  fileName: "bon-de-commande",
  fields: {
    commande: text("commande"),
    nombre_de_tasses: text("quantite"),
    date: text("date"),
    adresse_de_facturation: text("adresse"),
    avec_lait: drawnBox("acc", "lait"),
    avec_sucre: drawnBox("acc", "sucre"),
    avec_citron: drawnBox("acc", "citron"),
    instructions: strictText("instructions", "Instructions", {
      review: {
        label: "Instructions",
        overflowing:
          "Ces instructions sont trop longues pour le bon. Raccourcissez-les pour continuer.",
        fitting:
          "Ces instructions figureront sur le bon. Vous pouvez les modifier.",
        empty:
          "Vous pouvez ajouter des instructions, ou laisser ce champ vide.",
      },
    }),
  },
  drawings: { au_nom_de: at({ page: 1, x: 36, y: 174, width: 348 }) },
};
