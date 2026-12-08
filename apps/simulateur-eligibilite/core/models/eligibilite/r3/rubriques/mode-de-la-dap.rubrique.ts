// Le mode de transport de la DAP et ses liens (rubrique ②, « hormis l'avion
// ou le bateau ») : ceux de la PMT, tant que le trajet peut avoir une partie
// terrestre. Quand Q2.3.2.terrestre l'écarte, la ligne régulière est tout le
// trajet : aucune case du mode terrestre ne se coche, même si P1 a établi ses
// critères. Les faits de P1 restent acquis : une réponse « Oui » les recoche.
//
// Une réponse absente, sans avion ni bateau, n'écarte rien (R03) : la DAP
// coche son mode comme la PMT. La réponse se lit comme R2 la lit.

import type { Condition } from "../../../../socle/index.ts";
import { CompositionDuTransport } from "../../cibles/composition-du-transport.vo.ts";
import { given } from "../../questions/reponses.ts";
import { LIENS, type Liens } from "./liens.rubrique.ts";
import { MODE, type Mode } from "./mode.rubrique.ts";
import type { Rubrique } from "./rubrique.types.ts";

const partieTerrestrePossible = given
  .question("Q2.3.2.terrestre")
  .answer()
  .compute(CompositionDuTransport.partieTerrestreDe)
  .compute((partieTerrestre) => partieTerrestre !== "absente");

export const MODE_DE_LA_DAP: Rubrique<Mode & Liens> = {
  mode_tap_ou_tpmr: siPartieTerrestre(MODE.mode_tap_ou_tpmr),
  mode_individual: siPartieTerrestre(MODE.mode_individual),
  mode_public: siPartieTerrestre(MODE.mode_public),
  ambulance_position_allongee_demi_assise: siPartieTerrestre(
    MODE.ambulance_position_allongee_demi_assise,
  ),
  ambulance_surveillance_constante: siPartieTerrestre(
    MODE.ambulance_surveillance_constante,
  ),
  ambulance_oxygene: siPartieTerrestre(MODE.ambulance_oxygene),
  ambulance_brancardage_portage: siPartieTerrestre(
    MODE.ambulance_brancardage_portage,
  ),
  ambulance_isolement_asepsie: siPartieTerrestre(
    MODE.ambulance_isolement_asepsie,
  ),
  partage_incompatible: siPartieTerrestre(MODE.partage_incompatible),
  fauteuil: siPartieTerrestre(MODE.fauteuil),
  accompagnant: siPartieTerrestre(MODE.accompagnant),
  lien_ald: siPartieTerrestre(LIENS.lien_ald),
  lien_atmp: siPartieTerrestre(LIENS.lien_atmp),
  lien_atmp_date: LIENS.lien_atmp_date.computeWith(
    partieTerrestrePossible,
    (date, possible) => (possible ? date : undefined),
  ),
};

// ---- implémentation ----

// La case, si le trajet peut avoir une partie terrestre ; vide sinon.
function siPartieTerrestre(coche: Condition): Condition {
  return partieTerrestrePossible.and(coche);
}
