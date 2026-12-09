import type { Accident } from "./rubriques/accident.rubrique.ts";
import type { Beneficiaire } from "./rubriques/beneficiaire.rubrique.ts";
import type { Exoneration } from "./rubriques/exoneration.rubrique.ts";
import type { Liens } from "./rubriques/liens.rubrique.ts";
import type { Mode } from "./rubriques/mode.rubrique.ts";
import type { Prescription } from "./rubriques/prescription.rubrique.ts";
import type { Trajet } from "./rubriques/trajet.rubrique.ts";

export type Permission = {
  readonly debut_hospitalisation?: string;
  readonly nombre?: string;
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
