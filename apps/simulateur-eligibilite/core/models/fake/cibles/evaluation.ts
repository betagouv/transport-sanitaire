import { PublicodesDecisionEngine } from "../../../socle/decision-engine/publicodes-decision-engine.adapter.ts";
import { CiblesDeLaCommande } from "./cibles-de-la-commande.service.ts";

export const CIBLES_DE_LA_COMMANDE = new CiblesDeLaCommande(
  new PublicodesDecisionEngine(
    {
      boisson_choisie: { titre: "Boisson choisie" },
      lait: { titre: "Du lait est demandé" },
      citron: { titre: "Du citron est demandé" },
      boisson_chaude: {
        "une de ces conditions": [
          "boisson_choisie = 'the'",
          "boisson_choisie = 'cafe'",
        ],
      },
      lait_tourne: { "toutes ces conditions": ["lait", "citron"] },
    },
    ["boisson_chaude", "lait_tourne"],
  ),
);
