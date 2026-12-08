// La DAP : ce que dit la demande d'accord préalable (S3139h, Cerfa 11575*08).
// Elle sert aussi à la demande d'examen d'un transport à l'étranger. Où chaque
// entrée s'écrit dans le gabarit est dans `front/models/eligibilite/r3/s3139h/`.
//
// Elle reprend les rubriques de la PMT (`rubriques/`), sauf ses motifs : la
// DAP a les siens, et la situation d'un transport par avion ou bateau. Son
// mode et ses liens sont ceux de la PMT, sauf quand le trajet n'est que la
// ligne régulière : ils restent alors vides.

import type { CerfaMapping } from "../../../socle/index.ts";
import { ACCIDENT } from "./rubriques/accident.rubrique.ts";
import { AVION_OU_BATEAU } from "./rubriques/avion-ou-bateau.rubrique.ts";
import { BENEFICIAIRE } from "./rubriques/beneficiaire.rubrique.ts";
import { CENTRE_DE_REFERENCE } from "./rubriques/centre-de-reference.rubrique.ts";
import { EXONERATION } from "./rubriques/exoneration.rubrique.ts";
import { MODE_DE_LA_DAP } from "./rubriques/mode-de-la-dap.rubrique.ts";
import { MOTIFS_DE_LA_DAP } from "./rubriques/motifs-de-la-dap.rubrique.ts";
import { NOMBRE } from "./rubriques/nombre.rubrique.ts";
import { PRECISION_DE_L_URGENCE } from "./rubriques/precision-de-l-urgence.rubrique.ts";
import { PRESCRIPTION } from "./rubriques/prescription.rubrique.ts";
import { TEXTE_MEDICAL } from "./rubriques/texte-medical.rubrique.ts";
import { TRAJET } from "./rubriques/trajet.rubrique.ts";
import { URGENCE } from "./rubriques/urgence.rubrique.ts";
import type { DtoS3139h } from "./s3139h.types.ts";

// Le DTO de la DAP, rubrique par rubrique.
export const VERS_LA_DAP: CerfaMapping<DtoS3139h> = {
  fields: {
    ...ACCIDENT,
    ...BENEFICIAIRE,
    ...MOTIFS_DE_LA_DAP,
    ...AVION_OU_BATEAU,
    ...MODE_DE_LA_DAP,
    ...TRAJET,
    ...NOMBRE,
    ...URGENCE,
    ...PRECISION_DE_L_URGENCE,
    ...TEXTE_MEDICAL,
    ...CENTRE_DE_REFERENCE,
    ...EXONERATION,
    ...PRESCRIPTION,
  },
  drawings: {},
};
