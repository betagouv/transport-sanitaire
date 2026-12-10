import { unFait } from "../../../socle/index.ts";
import {
  AVEC,
  BOISSON,
  PAS_ENCORE_VALIDES,
  RIEN_COMMANDE,
} from "./lectures-des-faits.ts";

export const lait = unFait("lait")
  .nonSi(BOISSON.is("rien"), RIEN_COMMANDE)
  .ouiSi(AVEC.checked("lait"))
  .nonSiEcartee(AVEC, "lait")
  .nonSi(
    AVEC.isValidated().and(AVEC.offered("lait").not()),
    "« lait » ne se sert pas avec cette boisson.",
  )
  .sinon(PAS_ENCORE_VALIDES);
