import { Q1_3, Q1_3_A } from "../../p1/questions/q1-3.question.ts";
import { given } from "../../question.ts";
import { Q2_2_1 } from "../questions/q2-2-1.question.ts";

export const unRetourPenitentiaire = given
  .question(Q2_2_1)
  .answer()
  .checked("10_RETOUR_PENITENTIAIRE");

const PREUVES_QUALIFIEES = [
  "fait_critere_allonge",
  "fait_critere_brancard",
  "fait_critere_surveillance",
  "fait_critere_oxygene",
  "fait_critere_asepsie",
  "fait_critere_tap",
  "fait_critere_fauteuil",
  "fait_ald_liee",
  "fait_mineur_soins_prolonges_reconnus",
] as const;
const cas = given.question(Q1_3).answer();
const uneSeanceDuDeplacement = cas
  .checked("3_CHIMIOTHERAPIE")
  .or(cas.checked("4_RADIOTHERAPIE"))
  .or(given.question(Q1_3_A).answer().is("1_OUI"));
const uneIndicationEtablie = PREUVES_QUALIFIEES.map((fait) =>
  given.fait(fait).isOui(),
).reduce((une, autre) => une.or(autre), uneSeanceDuDeplacement);

export const uneIndicationAPoser = unRetourPenitentiaire.and(
  uneIndicationEtablie.not(),
);
