// Le DTO de la prescription médicale de transport (S3138g) : ce que l'écran
// doit placer dans son gabarit (`s3138g.ts`).

import type { Accident } from "./rubriques/accident.rubrique.ts";
import type { Beneficiaire } from "./rubriques/beneficiaire.rubrique.ts";
import type { CentreDeReference } from "./rubriques/centre-de-reference.rubrique.ts";
import type { Exoneration } from "./rubriques/exoneration.rubrique.ts";
import type { Mode } from "./rubriques/mode.rubrique.ts";
import type { Motifs } from "./rubriques/motifs.rubrique.ts";
import type { Nombre } from "./rubriques/nombre.rubrique.ts";
import type { PrecisionDeLUrgence } from "./rubriques/precision-de-l-urgence.rubrique.ts";
import type { Prescription } from "./rubriques/prescription.rubrique.ts";
import type { TexteMedical } from "./rubriques/texte-medical.rubrique.ts";
import type { Trajet } from "./rubriques/trajet.rubrique.ts";
import type { Urgence } from "./rubriques/urgence.rubrique.ts";

/**
 * Les soins de pension militaire : Oui s'ils sont établis, Non s'ils sont
 * écartés en Q2.2.1, rien sinon.
 */
export type Pension = {
  readonly pension_militaire_oui: boolean;
  readonly pension_militaire_non: boolean;
};

export type DtoS3138g = {
  fields: Accident &
    Beneficiaire &
    Motifs &
    Mode &
    Trajet &
    Nombre &
    Urgence &
    TexteMedical &
    CentreDeReference &
    Exoneration &
    Pension &
    Prescription;
  drawings: PrecisionDeLUrgence;
};
