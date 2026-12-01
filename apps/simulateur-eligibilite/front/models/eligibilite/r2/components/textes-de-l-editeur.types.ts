// Ce que l'écran reçoit du chargement des textes de R2
// (`textes-de-l-editeur.service.ts`).

import type { CatalogueResultats } from "../../../../../core/models/eligibilite/r2/textes/catalogue.types";

/** Le catalogue chargé, ou l'échec du chargement : le réseau peut manquer. */
export type Chargement =
  | { readonly catalogue: CatalogueResultats }
  | { readonly echec: true };
