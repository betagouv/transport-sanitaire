// Les textes de R2 tels que l'écran les attend : le catalogue de l'éditeur
// (`R2.catalogue`), chargé une fois par session, ou
// l'échec de son chargement.

import { R2 } from "../../../../../core/models/eligibilite/r2/r2.service";
import type { Chargement } from "./textes-de-l-editeur.types";

export class TextesDeLEditeur {
  static #attente: Promise<Chargement> | undefined;

  /**
   * La même promesse à chaque appel, pour qu'un composant la lise avec `use()`
   * sans la recréer à chaque affichage. Elle ne rejette jamais ; un échec est
   * oublié, pour que l'affichage suivant retente le chargement.
   */
  static catalogueDeLaSession(): Promise<Chargement> {
    TextesDeLEditeur.#attente ??= R2.catalogue().then(
      (catalogue) => ({ catalogue }),
      () => {
        TextesDeLEditeur.#attente = undefined;
        return { echec: true } as const;
      },
    );
    return TextesDeLEditeur.#attente;
  }
}
