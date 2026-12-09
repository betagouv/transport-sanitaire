import type { StrictOptions } from "../../../../socle";

export const LIBELLE_DE_LA_PRECISION = "Précision sur l’urgence";

export const PRECISION_STRICTE: StrictOptions = {
  size: 8,
  overflowMessage:
    "Raccourcissez la précision sur l’urgence pour pouvoir imprimer ou télécharger le document.",
  requiredMessage: "Précisez l’urgence.",
};
