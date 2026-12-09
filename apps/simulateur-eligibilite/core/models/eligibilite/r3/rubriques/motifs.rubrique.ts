import { given } from "../../questions/reponses.ts";
import { LIENS } from "./liens.rubrique.ts";
import type { Rubrique } from "./rubrique.types.ts";

export type Motifs = {
  readonly hospitalisation: boolean;
  readonly ald_exo: boolean;
  readonly ald_non_exo: boolean;
  readonly atmp: boolean;
  readonly atmp_date?: string;
};

export const MOTIFS: Rubrique<Motifs> = {
  hospitalisation: given
    .cible("cible_hospitalisation_ou_seances_assimilees")
    .isOui(),
  ald_exo: LIENS.lien_ald,
  ald_non_exo: given.cible("cible_mineur_ald_non_exonerante_reconnue").isOui(),
  atmp: LIENS.lien_atmp,
  atmp_date: LIENS.lien_atmp_date,
};
