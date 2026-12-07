// Ce qui clôt un questionnaire, sous les questions de sa dernière page, une
// fois celles-ci répondues : de quoi relire avant l'étape suivante. Le
// questionnaire sait où l'afficher et quand « Suivant » attend, pas ce que
// c'est. Une page qui se clôt ainsi n'avance pas d'elle-même : son bouton reste.
// Pendant que la suite se prépare, la page se fige : ses champs et
// « Précédent » attendent, sous ce que la clôture en dit.

import type { ReactNode } from "react";
import type { Answers } from "../../../core/socle/questionnaire-engine";
import type { Simulation } from "../../../core/socle/simulation";

export type Closing = {
  /** Ce qui s'affiche sous les questions. */
  readonly below: ReactNode;
  /** « Suivant » attend. */
  readonly blocked: boolean;
  /** La suite se prépare : les champs et « Précédent » attendent aussi. */
  readonly frozen?: boolean;
  /** Ce qui se dit de la suite, sous la page, hors de ce qui se fige. */
  readonly after?: ReactNode;
  /** La simulation validée, avec ce que la clôture y ajoute. */
  readonly commit: (validated: Simulation) => Simulation;
};

/** Rien ne clôt le questionnaire. */
export type NoClosing = undefined;

/** La clôture du questionnaire, sur le brouillon de sa dernière page. */
export type ClosingOf = (draft: Answers) => Closing | NoClosing;
