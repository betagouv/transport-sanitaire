// Le DTO de la demande d'accord préalable (S3139h) : ce que l'écran doit
// placer dans son gabarit (`s3139h.ts`).

import type { Accident } from "./rubriques/accident.rubrique.ts";
import type { AvionOuBateau } from "./rubriques/avion-ou-bateau.rubrique.ts";
import type { Beneficiaire } from "./rubriques/beneficiaire.rubrique.ts";
import type { CentreDeReference } from "./rubriques/centre-de-reference.rubrique.ts";
import type { Exoneration } from "./rubriques/exoneration.rubrique.ts";
import type { Liens } from "./rubriques/liens.rubrique.ts";
import type { Mode } from "./rubriques/mode.rubrique.ts";
import type { MotifsDeLaDap } from "./rubriques/motifs-de-la-dap.rubrique.ts";
import type { Nombre } from "./rubriques/nombre.rubrique.ts";
import type { PrecisionDeLUrgence } from "./rubriques/precision-de-l-urgence.rubrique.ts";
import type { Prescription } from "./rubriques/prescription.rubrique.ts";
import type { TexteMedical } from "./rubriques/texte-medical.rubrique.ts";
import type { Trajet } from "./rubriques/trajet.rubrique.ts";
import type { Urgence } from "./rubriques/urgence.rubrique.ts";

export type DtoS3139h = {
  fields: Accident &
    Beneficiaire &
    MotifsDeLaDap &
    AvionOuBateau &
    Mode &
    Liens &
    Trajet &
    Nombre &
    Urgence &
    PrecisionDeLUrgence &
    TexteMedical &
    CentreDeReference &
    Exoneration &
    Prescription;
  drawings: Record<never, never>;
};
