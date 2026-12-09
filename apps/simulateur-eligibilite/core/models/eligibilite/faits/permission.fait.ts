import { unFait } from "../../../socle/index.ts";
import {
  given,
  UN_SEJOUR_ECARTE,
  UN_SEJOUR_EN_HAD,
  UNE_SORTIE_VERS_LA_PRISON,
} from "./lectures-des-faits.ts";

export const permission = unFait("fait_permission")
  .applique(UNE_SORTIE_VERS_LA_PRISON)
  .nonSi(
    given
      .question("Q2.2.1")
      .answer()
      .isPresent()
      .and(given.question("Q2.1.g").answer().is("1_ENTREE")),
    "Aucun séjour en cours, donc aucune permission.",
  )
  .applique(UN_SEJOUR_ECARTE)
  .nonSi(
    UN_SEJOUR_EN_HAD,
    "Une Hospitalisation à Domicile n'ouvre aucune permission.",
  )
  .ouiSi(given.question("Q2.2.1.a").answer().is("1_OUI"))
  .nonSi(given.question("Q2.2.1.a").answer().is("2_NON"))
  .sinon("Q2.2.1 n'établit pas encore de permission.");
