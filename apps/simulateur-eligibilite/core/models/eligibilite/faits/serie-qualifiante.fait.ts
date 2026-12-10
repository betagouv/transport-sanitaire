import { unFait } from "../../../socle/index.ts";
import { given } from "./lectures-des-faits.ts";

const SERIE = given.question("Q2.3.3").answer();

export const serieQualifiante = unFait("fait_serie_qualifiante")
  .ouiSi(SERIE.is("1_OUI"))
  .nonSi(SERIE.is("2_NON"))
  .inconnuSi(
    given.question("Q2.3.1").answer().is("1_CINQUANTE_KM_OU_MOINS"),
    "Q2.3.3 ne se pose pas : le trajet ne dépasse pas 50 km.",
  )
  .sinon("Q2.3.3 n'est pas encore validée.");
