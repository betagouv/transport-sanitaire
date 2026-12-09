import type { CatalogueResultats } from "../../../../../core/models/eligibilite/r2/textes/catalogue.types";

export type Chargement =
  | { readonly catalogue: CatalogueResultats }
  | { readonly echec: true };
