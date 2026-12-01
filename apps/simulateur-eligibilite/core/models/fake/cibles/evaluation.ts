// Des faits aux cibles : le calcul du modèle de démonstration
// (`cibles-de-la-commande.service.ts`), câblé sur le moteur de décision du
// socle et sur les règles de la mise en garde.

import { PublicodesDecisionEngine } from "../../../socle/decision-engine/publicodes-decision-engine.adapter.ts";
import { CiblesDeLaCommande } from "./cibles-de-la-commande.service.ts";

/**
 * Les cibles de faits donnés. Le moteur ne reçoit pas un fait absent : avec du
 * lait et un citron à décider au service, la mise en garde reste indéfinie.
 * Sans lait, elle est décidée, citron connu ou non.
 */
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
