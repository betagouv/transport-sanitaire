import { unFait } from "../../../socle/index.ts";
import { given } from "./lectures-des-faits.ts";

const reconnaissance = given.question("Q2.2.4").answer();

export const mineurSoinsProlongesAVerifier = unFait(
  "fait_mineur_soins_prolonges_a_verifier",
)
  .ouiSi(reconnaissance.is("3_A_VERIFIER"))
  .nonSi(reconnaissance.isOneOf("1_OUI", "2_NON"))
  .sinon("Aucune réponse à Q2.2.4 n'établit une reconnaissance à vérifier.");
