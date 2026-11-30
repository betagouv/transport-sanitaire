// Les textes de R2 tels que l'écran les attend : le catalogue de l'éditeur
// (`R2.catalogue`), chargé une fois par session, ou
// l'échec de son chargement.

import { R2 } from "../../../../../core/models/eligibilite/r2/r2.service";
import type { CatalogueResultats } from "../../../../../core/models/eligibilite/r2/textes/catalogue.types";

/** Le catalogue chargé, ou l'échec du chargement : le réseau peut manquer. */
export type Chargement =
  | { readonly catalogue: CatalogueResultats }
  | { readonly echec: true };

/**
 * La même promesse à chaque appel, pour qu'un composant la lise avec `use()`
 * sans la recréer à chaque affichage. Elle ne rejette jamais ; un échec est
 * oublié, pour que l'affichage suivant retente le chargement.
 */
export function catalogueDeLaSession(): Promise<Chargement> {
  attente ??= R2.catalogue().then(
    (catalogue) => ({ catalogue }),
    () => {
      attente = undefined;
      return { echec: true } as const;
    },
  );
  return attente;
}

// ---- implémentation ----

let attente: Promise<Chargement> | undefined;
