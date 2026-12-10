import type { ValueOf } from "../../../socle/index.ts";
import { given } from "../questions/reponses.ts";

const LU_PAR_LE_RESULTAT = given.all({
  commande: given.cible("commande"),
  tourne: given.cible("lait_tourne"),
  service: given
    .question("service")
    .answer()
    .compute((service) => service.checkedBoxes()),
});

export type LuParLeResultat = ValueOf<typeof LU_PAR_LE_RESULTAT>;

export class R2 {
  static readonly lit = LU_PAR_LE_RESULTAT;
}
