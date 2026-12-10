import type { CerfaMapping } from "../../../socle/index.ts";
import { given } from "../questions/reponses.ts";
import { ACCIDENT } from "./rubriques/accident.rubrique.ts";
import { BENEFICIAIRE } from "./rubriques/beneficiaire.rubrique.ts";
import { CENTRE_DE_REFERENCE } from "./rubriques/centre-de-reference.rubrique.ts";
import { EXONERATION } from "./rubriques/exoneration.rubrique.ts";
import { MODE } from "./rubriques/mode.rubrique.ts";
import { MOTIFS } from "./rubriques/motifs.rubrique.ts";
import { NOMBRE } from "./rubriques/nombre.rubrique.ts";
import { PRECISION_DE_L_URGENCE } from "./rubriques/precision-de-l-urgence.rubrique.ts";
import { PRESCRIPTION } from "./rubriques/prescription.rubrique.ts";
import type { Rubrique } from "./rubriques/rubrique.types.ts";
import { TEXTE_MEDICAL } from "./rubriques/texte-medical.rubrique.ts";
import { TRAJET } from "./rubriques/trajet.rubrique.ts";
import { URGENCE } from "./rubriques/urgence.rubrique.ts";
import type { DtoS3138g, Pension } from "./s3138g.types.ts";

const pension = given.cible("cible_situation_pension_militaire");

const PENSION: Rubrique<Pension> = {
  pension_militaire_oui: pension.isOui(),
  pension_militaire_non: pension.isNon(),
};

export const VERS_LA_PMT: CerfaMapping<DtoS3138g> = {
  fields: {
    ...ACCIDENT,
    ...BENEFICIAIRE,
    ...MOTIFS,
    ...MODE,
    ...TRAJET,
    ...NOMBRE,
    ...URGENCE,
    ...TEXTE_MEDICAL,
    ...CENTRE_DE_REFERENCE,
    ...EXONERATION,
    ...PENSION,
    ...PRESCRIPTION,
  },
  drawings: { ...PRECISION_DE_L_URGENCE },
};
