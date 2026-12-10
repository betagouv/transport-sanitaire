import { given } from "../../questions/reponses.ts";
import type { Rubrique } from "./rubrique.types.ts";

export type Liens = {
  readonly lien_ald: boolean;
  readonly lien_atmp: boolean;
  readonly lien_atmp_date?: string;
};

const atmp = given.cible("cible_situation_at_mp").isOui();

export const LIENS: Rubrique<Liens> = {
  lien_ald: given
    .cible("cible_ald_juridiquement_qualifiante_3_ou_4_degres")
    .isOui(),
  lien_atmp: atmp,
  lien_atmp_date: atmp.computeWith(
    given.question("Q3.6.1").answer(),
    (lie, { value }) => (lie ? value : undefined),
  ),
};
