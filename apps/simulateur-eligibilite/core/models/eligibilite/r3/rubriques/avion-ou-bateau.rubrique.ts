import type { Condition } from "../../../../socle/index.ts";
import { given } from "../../questions/reponses.ts";
import { MOTIFS } from "./motifs.rubrique.ts";
import { MOTIFS_DE_LA_DAP } from "./motifs-de-la-dap.rubrique.ts";
import type { Rubrique } from "./rubrique.types.ts";

export type AvionOuBateau = {
  readonly air_accompagnant: boolean;
  readonly air_hospitalisation: boolean;
  readonly air_ald_exo: boolean;
  readonly air_ald_non_exo: boolean;
  readonly air_atmp: boolean;
  readonly air_atmp_date?: string;
};

const avionOuBateau = MOTIFS_DE_LA_DAP.avion_bateau;

export const AVION_OU_BATEAU: Rubrique<AvionOuBateau> = {
  air_accompagnant: siAvionOuBateau(
    given.cible("cible_personne_accompagnante").isOui(),
  ),
  air_hospitalisation: siAvionOuBateau(MOTIFS.hospitalisation),
  air_ald_exo: siAvionOuBateau(MOTIFS.ald_exo),
  air_ald_non_exo: MOTIFS.ald_non_exo,
  air_atmp: siAvionOuBateau(MOTIFS.atmp),
  air_atmp_date: avionOuBateau.computeWith(MOTIFS.atmp_date, (motif, date) =>
    motif ? date : undefined,
  ),
};

function siAvionOuBateau(coche: Condition): Condition {
  return avionOuBateau.and(coche);
}
