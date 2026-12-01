// La forme de la page du prescripteur, pour les issues sans fiche patient :
// que `TexteOrientee` écrit, et que l'écran affiche.

import type { Motif } from "../textes/motif.types.ts";

/**
 * Un point de « Pourquoi ce résultat ? » : un titre, s'il en a un, et ses
 * paragraphes.
 */
export type ElementDuPourquoi = {
  readonly titre?: string;
  readonly paragraphes: readonly string[];
};

/**
 * La page du prescripteur. Une section sans texte manque : rien n'est inventé.
 */
export type TexteDuPrescripteur = {
  readonly titre: string;
  readonly introduction?: string;
  readonly pourquoi?: {
    readonly titre: string;
    readonly elements: readonly ElementDuPourquoi[];
  };
  readonly questions: readonly string[];
  readonly actions: readonly string[];
  readonly avertissement?: string;
  /**
   * Les scénarios que la page montre. Sans liste, ses points n'ont pas
   * d'identifiant au catalogue : ceux du pourquoi de l'étranger.
   */
  readonly motifs?: readonly Motif[];
};
