import { unFait } from "../../../socle/index.ts";
import {
  given,
  SANS_SEANCE_NI_SEJOUR,
  UN_SEJOUR_EN_ETABLISSEMENT,
  UN_SEJOUR_EN_HAD,
} from "./lectures-des-faits.ts";

const SANS_SEANCE_NI_SEJOUR_HORS_Q21 = SANS_SEANCE_NI_SEJOUR.and(
  given.question("Q2.1").answer().is("9_TRANSFERT").not(),
);

export const hospitalisation = unFait("fait_hospitalisation")
  .ouiSi(UN_SEJOUR_EN_ETABLISSEMENT, "Un séjour effectif en établissement.")
  .ouiSi(
    given
      .question("Q2.5")
      .answer()
      .is("2_AUTRE_DEPLACEMENT")
      .and(UN_SEJOUR_EN_HAD.not()),
  )
  .nonSi(
    SANS_SEANCE_NI_SEJOUR_HORS_Q21.and(
      given.question("Q2.2.1").answer().isPresent(),
    )
      .and(given.question("Q2.2.1").answer().offered("1_HOSPITALISATION"))
      .and(
        given.question("Q2.2.1").answer().checked("1_HOSPITALISATION").not(),
      ),
    "Ni séance qualifiante en Q1.3, ni séjour en Q2.1 ; « déjà hospitalisé » écarté.",
  )
  .ouiSi(given.question("Q2.1.g").answer().isOneOf("1_ENTREE", "2_SORTIE"))
  .ouiSi(
    given
      .question("Q1.3")
      .answer()
      .checked("3_CHIMIOTHERAPIE")
      .or(given.question("Q1.3").answer().checked("4_RADIOTHERAPIE")),
  )
  .ouiSi(
    given.question("Q1.3.a").answer().is("1_OUI"),
    "Une séance d'hémodialyse.",
  )
  .inconnuSi(
    given.question("Q1.3").answer().isPresent(),
    "Aucune séance qualifiante en P1 : Q2.1.g décidera.",
  )
  .sinon("Q1.3 n'est pas encore validée.");
