// fait_convocation_condition_inverifiable : condition décisive de la
// convocation évoquée réellement invérifiable.
//
// Seule une réponse le dit : « Je ne peux pas le vérifier » à l'agrément du
// fournisseur (Q2.10.a) ou à l'appareillage (Q2.10.b), sans qu'une autre
// réponse tranche déjà la convocation. Une question sans réponse ne l'établit
// pas : la précision reste accessible, et les règles la demandent
// (`cible_convocation_a_preciser`). Établi, il envoie à la caisse
// (`cible_convocation_inconnue_decisive`).
//
// Il suit `REFERENTIEL/16_RELEASE_10_2_3.md` (v10.2.3), que
// `CONTRAT_REPONSES_FAITS.json` ne reprend pas encore.

import { unFait } from "../../../socle/index.ts";
import { given } from "./communs.ts";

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
