import { Cible, type DecisionEngine } from "../../../socle/index.ts";
import type { Faits } from "../faits/noms.constants.ts";
import { Commande } from "./commande.service.ts";
import type { Cibles } from "./noms.types.ts";

export class CiblesDeLaCommande {
  readonly #miseEnGarde: MiseEnGarde;

  constructor(miseEnGarde: MiseEnGarde) {
    this.#miseEnGarde = miseEnGarde;
  }

  de({ boisson, accompagnements, ...connus }: Faits): Cibles {
    return {
      commande: Cible.of(Commande.de(boisson, accompagnements)),
      ...this.#miseEnGarde.cibles(connus),
    };
  }
}

type MiseEnGarde = DecisionEngine<
  Pick<Faits, "boisson_choisie" | "lait" | "citron">,
  Pick<Cibles, "boisson_chaude" | "lait_tourne">
>;
