// Le DTO de la prescription de permission de sortie (S3141) : ce que l'écran
// doit placer dans son gabarit (`s3141.ts`).

import type { Accident } from "./rubriques/accident.rubrique.ts";
import type { Beneficiaire } from "./rubriques/beneficiaire.rubrique.ts";
import type { Exoneration } from "./rubriques/exoneration.rubrique.ts";
import type { Liens } from "./rubriques/liens.rubrique.ts";
import type { Mode } from "./rubriques/mode.rubrique.ts";
import type { Prescription } from "./rubriques/prescription.rubrique.ts";
import type { Trajet } from "./rubriques/trajet.rubrique.ts";

/**
 * La permission : depuis quand le patient est hospitalisé (Q2.8.1), et, pour
 * plusieurs permissions, leur nombre mensuel de trajets (Q3.1.3) et la fin de
 * leur période (Q2.8.6). Une seule permission laisse ces deux-là vides : ce
 * n'est pas une fréquence.
 */
export type Permission = {
  /** `AAAA-MM-JJ`. */
  readonly debut_hospitalisation?: string;
  readonly nombre?: string;
  /** `AAAA-MM-JJ`. */
  readonly periode_fin?: string;
};

export type DtoS3141 = {
  fields: Accident &
    Beneficiaire &
    Permission &
    Mode &
    Liens &
    Trajet &
    Exoneration &
    Prescription;
  drawings: Record<never, never>;
};
