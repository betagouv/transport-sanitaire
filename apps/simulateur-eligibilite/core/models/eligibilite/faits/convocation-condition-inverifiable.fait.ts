import { unFait } from "../../../socle/index.ts";
import { given } from "./lectures-des-faits.ts";

const UN_APPAREILLAGE = given.question("Q2.10").answer().is("6_APPAREILLAGE");
const AGREMENT = given.question("Q2.10.a").answer();
const APPAREILLAGE = given.question("Q2.10.b").answer();

export const convocationConditionInverifiable = unFait(
  "fait_convocation_condition_inverifiable",
)
  .ouiSi(
    given
      .fait("fait_convocation")
      .isInconnu()
      .and(UN_APPAREILLAGE)
      .and(
        AGREMENT.is("3_NE_PEUX_PAS_VERIFIER").or(
          APPAREILLAGE.is("5_NE_PEUX_PAS_PRECISER"),
        ),
      ),
    "L'agrément ou l'appareillage ne peut pas se vérifier.",
  )
  .sinon("Aucune condition de la convocation n'est déclarée invérifiable.");
