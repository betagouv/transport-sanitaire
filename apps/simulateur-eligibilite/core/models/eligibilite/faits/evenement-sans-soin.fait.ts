import { unFait } from "../../../socle/index.ts";
import { given } from "./lectures-des-faits.ts";

export const evenementSansSoin = unFait("fait_evenement_sans_soin")
  .ouiSi(
    given.fait("fait_permission_mineur_admissible").isOui(),
    "Une permission d'un mineur, admissible.",
  )
  .ouiSi(
    given
      .fait("fait_permission")
      .isOui()
      .and(given.question("Q2.7").answer().is("3_ADULTE_AUTORISEE")),
    "Une permission d'un adulte, autorisée pour les soins ou l'organisation.",
  )
  .ouiSi(
    given.fait("fait_permission_charge_patient").isOui(),
    "Un transport exceptionnel demandé par l'adulte, confirmé.",
  )
  .ouiSi(given.fait("fait_convocation").isOui(), "Une convocation qualifiée.")
  .ouiSi(given.fait("fait_dap_maternite").isOui(), "L'Engagement maternité.")
  .nonSi(
    given
      .fait("fait_permission")
      .isNon()
      .and(given.fait("fait_convocation").isNon())
      .and(given.fait("fait_dap_maternite").isNon()),
    "Ni permission, ni convocation, ni Engagement maternité.",
  )
  .sinon("Aucune qualification positive du trajet.");
