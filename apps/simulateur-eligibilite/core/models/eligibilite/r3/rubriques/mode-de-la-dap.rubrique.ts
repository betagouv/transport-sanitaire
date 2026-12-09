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

function siPartieTerrestre(coche: Condition): Condition {
  return partieTerrestrePossible.and(coche);
}
