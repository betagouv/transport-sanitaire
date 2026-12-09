import { unFait } from "../../../socle/index.ts";
import {
  given,
  UN_SEJOUR_ECARTE,
  UN_SEJOUR_EN_HAD,
  UNE_ENTREE_SIMPLE,
  UNE_PERMISSION_ECARTE_LE_TRANSFERT,
  UNE_SORTIE_VERS_LA_PRISON,
} from "./lectures-des-faits.ts";
import { PAS_ENCORE_ETABLI } from "./noms.constants.ts";

export const centre15Interetablissements = unFait(
  "fait_centre15_interetablissements",
)
  .nonSi(UNE_ENTREE_SIMPLE, "Aucun transfert entre établissements.")
  .applique(UNE_SORTIE_VERS_LA_PRISON)
  .applique(UNE_PERMISSION_ECARTE_LE_TRANSFERT)
  .ouiSi(given.question("Q2.6").answer().checked("3_CENTRE_QUINZE"))
  .nonSiEcartee(given.question("Q2.6").answer(), "3_CENTRE_QUINZE")
  .nonSi(
    UN_SEJOUR_EN_HAD.and(given.question("Q2.6").answer().isPresent()).and(
      given.question("Q2.5").answer().is("1_TRANSFERT").not(),
    ),
    "Une Hospitalisation à Domicile n'est pas un transfert entre établissements.",
  )
  .nonSi(
    given.question("Q2.13.admission_had").answer().is("1_OUI"),
    "Un retour au domicile pour une admission en HAD n'est pas un transfert entre établissements.",
  )
  .inconnuSi(
    given.question("Q2.5").answer().is("1_TRANSFERT"),
    "Q2.6 dira si le Centre 15 l'a demandé.",
  )
  .nonSi(
    given.question("Q2.5").answer().is("2_AUTRE_DEPLACEMENT"),
    "Ce n'est pas un transfert entre établissements.",
  )
  .applique(UN_SEJOUR_ECARTE)
  .sinon(PAS_ENCORE_ETABLI);
