// Des faits aux cibles du modèle de démonstration : la commande, en une phrase
// (`commande.service.ts`), et la mise en garde que des règles décident, par le
// moteur de décision qu'on lui donne. Elle ne décide rien du transport.

import { Cible, type DecisionEngine } from "../../../socle/index.ts";
import type { Faits } from "../faits/noms.constants.ts";
import { Commande } from "./commande.service.ts";
import type { Cibles } from "./noms.types.ts";

export class CiblesDeLaCommande {
  readonly #miseEnGarde: MiseEnGarde;

  constructor(miseEnGarde: MiseEnGarde) {
    this.#miseEnGarde = miseEnGarde;
  }

  /** La commande se calcule en code, mais se lit comme toute cible. */
  de({ boisson, accompagnements, ...connus }: Faits): Cibles {
    return {
      commande: Cible.of(Commande.de(boisson, accompagnements)),
      ...this.#miseEnGarde.cibles(connus),
    };
  }
}

// ---- implémentation ----

// Le moteur qui décide de la mise en garde, sur le lait et le citron seuls.
type MiseEnGarde = DecisionEngine<
  Pick<Faits, "lait" | "citron">,
  Pick<Cibles, "lait_tourne">
>;
