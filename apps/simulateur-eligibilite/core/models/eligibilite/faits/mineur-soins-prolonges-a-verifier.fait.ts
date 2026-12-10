import { unFait } from "../../../socle/index.ts";

export const mineurSoinsProlongesAVerifier = unFait(
  "fait_mineur_soins_prolonges_a_verifier",
).sinon(
  "Aucune question ne le pose : Q1.3 n'a pas de réponse « je ne peux pas le vérifier ».",
);
