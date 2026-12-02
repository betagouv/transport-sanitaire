// fait_convocation_ecartee : convocation écartée sur preuve ou sans incidence
// démontrée.
//
// Il garde la preuve à part de `fait_convocation` : la convocation proposée et
// écartée en Q2.2.1.b, ou une catégorie de Q2.10 qui ne s'applique pas. Les
// règles en tirent `cible_convocation_sans_effet`, qui évite de demander une
// précision sans incidence. Sans cette preuve, le fait reste inconnu : un
// écran qui ne s'est pas posé n'écarte rien.
//
// Il suit `REFERENTIEL/16_RELEASE_10_2_3.md` (v10.2.3), que
// `CONTRAT_REPONSES_FAITS.json` ne reprend pas encore.

import { unFait } from "../../../socle/index.ts";
import { given } from "./communs.ts";

export const convocationEcartee = unFait("fait_convocation_ecartee")
  .ouiSi(
    given.fait("fait_convocation").isNon(),
    "La convocation est écartée pour ce trajet.",
  )
  .sinon("Aucune preuve n'écarte la convocation.");
