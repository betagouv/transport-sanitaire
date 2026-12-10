import { given } from "../../question.ts";

export const brancheDecisive = given
  .cible("cible_mode_coherent")
  .isOui()
  .and(
    given.cible("cible_orientation_sans_urgence_deja_etablie").isOui().not(),
  );
