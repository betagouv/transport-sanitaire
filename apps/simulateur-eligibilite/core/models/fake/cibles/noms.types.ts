import type { Cible } from "../../../socle/index.ts";

export type Cibles = {
  commande: Cible<string>;
  boisson_chaude: Cible<boolean>;
  lait_tourne: Cible<boolean>;
};
