import { unFait } from "../../../socle/index.ts";
import { given } from "./lectures-des-faits.ts";

export const aldExonerante3Ou4 = unFait("fait_ald_exonerante_3_ou_4")
  .ouiSi(
    given.question("Q1.3").answer().checked("2_ALD"),
    "Pris en charge à 100 %.",
  )
  .inconnuSi(
    given.question("Q1.3").answer().isPresent(),
    "Sans ALD cochée, son statut reste inconnu.",
  )
  .sinon("Q1.3 n'est pas encore validée.");
