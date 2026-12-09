// Les placements des pages validées, le temps d'une simulation : un retour
// rouvre une page avec ses panneaux à la même place, même après un résultat
// qui a remplacé le questionnaire à l'écran (`placement.vo.ts`). Une nouvelle
// simulation en part vide ; un rechargement les perd.

import { Placement } from "./placement.vo";

export class RememberedPlacements {
  readonly #byPage = new Map<string, Placement>();

  /** Le placement gardé pour cette page. Aucun : celui d'une page neuve. */
  of(page: string): Placement {
    return this.#byPage.get(page) ?? Placement.none();
  }

  /** Garde ce placement pour un retour sur la page. */
  keep(page: string, placement: Placement): void {
    this.#byPage.set(page, placement);
  }
}
