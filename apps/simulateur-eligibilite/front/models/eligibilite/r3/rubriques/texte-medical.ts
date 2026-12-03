// Le texte médical de la PMT et de la DAP, côté écran : son nom sur le cerfa,
// et ce que l'écran en dit quand le prescripteur le relit en fin de P3. Sa
// valeur est du métier
// (`core/models/eligibilite/r3/rubriques/texte-medical.rubrique.ts`).
//
// C'est un texte strict : il tient dans sa cellule à 9 pt, ou « Suivant »
// attend. Les trois phrases sont celles de l'éditeur (carte « Relire et
// modifier les éléments d’ordre médical en fin de P3 »).

import type { StrictOptions } from "../../../../socle";

/** Le titre de la rubrique sur le cerfa. */
export const LIBELLE_DU_TEXTE_MEDICAL =
  "Éléments d’ordre médical et commentaires";

/** Comment le texte médical se relit en fin de P3. */
export const TEXTE_MEDICAL_RELU: StrictOptions = {
  review: {
    label: "Éléments d’ordre médical",
    overflowing:
      "Ce texte est trop long pour tenir sur le volet médical de la prescription. Raccourcissez-le pour continuer.",
    fitting:
      "Ce texte figurera sur le volet médical de la prescription. Vous pouvez le modifier si nécessaire.",
    empty:
      "Vous pouvez ajouter une précision qui figurera sur le volet médical de la prescription, ou laisser ce champ vide.",
  },
};
