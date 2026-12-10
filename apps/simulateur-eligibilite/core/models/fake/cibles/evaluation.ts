import { PublicodesDecisionEngine } from "../../../socle/decision-engine/publicodes-decision-engine.adapter.ts";
import { CiblesDeLaCommande } from "./cibles-de-la-commande.service.ts";

export const CIBLES_DE_LA_COMMANDE = new CiblesDeLaCommande(
  new PublicodesDecisionEngine(
    {
      lait: { titre: "Du lait est demandé" },
      citron: { titre: "Du citron est demandé" },
      lait_tourne: { "toutes ces conditions": ["lait", "citron"] },
    },
    ["lait_tourne"],
  ),
);
