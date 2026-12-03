// fait_permission_charge_patient : permission à charge du patient prouvée.
//
// Q2.7 ne se pose qu'avec une permission acquise : sans elle, il vaut « non ».
// Un adulte à sa charge l'établit quand l'établissement le confirme (Q2.7.a).
// Sans cette confirmation, il reste inconnu : un « non » en ferait une
// permission ordinaire, et l'hospitalisation ouvrirait une PMT.
// La charge patient ne vaut que pour 20 ans ou plus.
//
// Il suit `CONTRAT_REPONSES_FAITS.json`.

import { unFait } from "../../../socle/index.ts";
import { given } from "./communs.ts";
import { PAS_ENCORE_ETABLI, SANS_PERMISSION } from "./noms.constants.ts";

const TRANCHE = given.question("Q2.7").answer();
const CONFIRMATION = given.question("Q2.7.a").answer();
const A_SA_CHARGE = TRANCHE.is("4_ADULTE_A_SA_CHARGE");

export const permissionChargePatient = unFait("fait_permission_charge_patient")
  .nonSi(given.fait("fait_permission").isNon(), SANS_PERMISSION)
  .nonSi(
    TRANCHE.isOneOf("1_MOINS_DE_SEIZE_ANS", "2_SEIZE_A_DIX_NEUF_ANS"),
    "La charge patient ne vaut que pour 20 ans ou plus.",
  )
  .ouiSi(A_SA_CHARGE.and(CONFIRMATION.is("1_OUI")))
  .inconnuSi(
    A_SA_CHARGE.and(CONFIRMATION.is("2_NON")),
    "L'établissement ne confirme pas la facturation au patient.",
  )
  .inconnuSi(A_SA_CHARGE, "Q2.7.a attend sa réponse.")
  .nonSi(TRANCHE.isPresent())
  .sinon(PAS_ENCORE_ETABLI);
