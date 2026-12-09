// La complétion qui suit le premier résultat : l'action qui verrouille et
// ouvre la partie suivante, si le résultat en a une. Le résultat en tire son
// bouton et son stepper ; le questionnaire, le nombre d'étapes qu'il annonce.
// Rouvert depuis un résultat sans complétion, sur les mêmes réponses validées,
// il annonce le même nombre d'étapes que lui (recette du 19 novembre 2026,
// constat 5).

import type { Context } from "../../../core/socle/questionnaire-engine";
import type { Simulation } from "../../../core/socle/simulation";
import type { Model } from "../model.types";

export class CompletionService {
  readonly #model: Model;

  constructor(model: Model) {
    this.#model = model;
  }

  /**
   * Le libellé de l'action qui complète, dans ce contexte de résultat. `null`
   * quand rien ne s'ouvre : ni page à poser, ni cerfa à remplir. Un modèle
   * peut donner un libellé sans avoir encore de partie à ouvrir ; le verrou ne
   * mène pas à un écran vide.
   */
  labelIn(context: Context): string | null {
    const { document, startLabel } = this.#model.core.cerfa;
    const opens =
      this.#model.core.complement.pages.length > 0 ||
      document.in(context) !== null;
    return opens ? startLabel.in(context) : null;
  }

  /**
   * Une partie peut encore suivre le questionnaire : ses réponses validées ne
   * sont pas complètes, ou le résultat où elles mènent a une complétion.
   */
  remainsPossible(simulation: Simulation): boolean {
    if (!simulation.isComplete()) return true;
    return this.labelIn(simulation.resultContext(new Date())) !== null;
  }
}
