import { unFait } from "../../../socle/index.ts";
import { given } from "./lectures-des-faits.ts";

export const typeDialyseNonVerifiable = unFait(
  "fait_type_dialyse_non_verifiable",
)
  .nonSi(given.question("Q1.3.a").answer().isPresent(), "Q1.3.a est répondue.")
  .nonSi(
    given
      .question("Q1.3")
      .answer()
      .isPresent()
      .and(given.question("Q1.3").answer().checked("5_DIALYSE").not()),
    "Q1.3 est validée sans dialyse en centre.",
  )
  .sinon("Q1.3 n'est pas encore validée.");
