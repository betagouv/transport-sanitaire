import { unFait } from "../../../socle/index.ts";
import { given } from "./lectures-des-faits.ts";
import { PAS_ENCORE_ETABLI } from "./noms.constants.ts";

const CATEGORIE = given.question("Q2.10").answer();
const AGREMENT = given.question("Q2.10.a").answer();
const APPAREILLAGE = given.question("Q2.10.b").answer();
const UN_APPAREILLAGE = CATEGORIE.is("6_APPAREILLAGE");

export const convocation = unFait("fait_convocation")
  .nonSi(CATEGORIE.is("7_AUCUNE"), "Ce motif de convocation ne s'applique pas.")
  .nonSi(
    UN_APPAREILLAGE.and(AGREMENT.is("2_NON")),
    "Le fournisseur n'est pas agréé, ce motif ne s'applique pas.",
  )
  .nonSi(
    UN_APPAREILLAGE.and(APPAREILLAGE.is("4_AUTRE")),
    "Hors des trois appareillages visés par R.322-10 2°, ce motif ne s'applique pas.",
  )
  .ouiSi(
    UN_APPAREILLAGE.and(AGREMENT.is("1_OUI")).and(
      APPAREILLAGE.isOneOf(
        "1_PROTHESE_OCULAIRE_FACIALE",
        "2_PODO_ORTHESE",
        "3_ORTHOPROTHESE",
      ),
    ),
  )
  .inconnuSi(
    UN_APPAREILLAGE,
    "L'agrément ou l'appareillage ne peut pas se vérifier ou se préciser. À vérifier.",
  )
  .ouiSi(CATEGORIE.isPresent())
  .inconnuSi(
    given.question("Q2.2.1.b").answer().checked("13_CONVOCATION"),
    "À qualifier dans sa branche.",
  )
  .nonSiEcartee(given.question("Q2.2.1.b").answer(), "13_CONVOCATION")
  .sinon(PAS_ENCORE_ETABLI);
