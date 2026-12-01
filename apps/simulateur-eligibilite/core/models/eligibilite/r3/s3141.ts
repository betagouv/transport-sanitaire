// Le S3141 : ce que dit la prescription de transport d'une permission de
// sortie, pour un patient de moins de 20 ans (Cerfa 3141). Où chaque entrée
// s'écrit dans le gabarit est dans `front/models/eligibilite/r3/s3141/`.
//
// Il assemble les rubriques que les cerfa partagent (`rubriques/`) et porte la
// seule qui lui est propre : la permission. Le S3141 n'a aucune rubrique
// médicale (COR-10).
//
// La case de l'accident causé par un tiers suit le libellé imprimé, pas
// l'état d'export du gabarit : voir le cerfa.

import type { CerfaMapping } from "../../../socle/index.ts";
import { given } from "../questions/reponses.ts";
import { ACCIDENT } from "./rubriques/accident.rubrique.ts";
import { BENEFICIAIRE } from "./rubriques/beneficiaire.rubrique.ts";
import { EXONERATION } from "./rubriques/exoneration.rubrique.ts";
import { LIENS } from "./rubriques/liens.rubrique.ts";
import { MODE } from "./rubriques/mode.rubrique.ts";
import { PRESCRIPTION } from "./rubriques/prescription.rubrique.ts";
import type { Rubrique } from "./rubriques/rubrique.types.ts";
import { TRAJET } from "./rubriques/trajet.rubrique.ts";
import type { DtoS3141, Permission } from "./s3141.types.ts";

const PERMISSION: Rubrique<Permission> = {
  debut_hospitalisation: given
    .question("Q2.8.1")
    .answer()
    .compute(({ value }) => value),
  nombre: given
    .question("Q3.1.3")
    .answer()
    .compute(({ value }) => (value === undefined ? undefined : String(value))),
  periode_fin: given
    .question("Q2.8.6")
    .answer()
    .compute(({ value }) => value),
};

// Le DTO du S3141, rubrique par rubrique.
export const VERS_LE_S3141: CerfaMapping<DtoS3141> = {
  fields: {
    ...ACCIDENT,
    ...BENEFICIAIRE,
    ...PERMISSION,
    ...MODE,
    ...LIENS,
    ...TRAJET,
    ...EXONERATION,
    ...PRESCRIPTION,
  },
  drawings: {},
};
