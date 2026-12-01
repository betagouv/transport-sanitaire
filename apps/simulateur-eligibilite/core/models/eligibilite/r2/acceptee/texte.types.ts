// La forme du texte de la fiche patient positive, que `TexteAcceptee` écrit et
// que l'écran affiche.

import type { CarteAffichee } from "../textes/cartes-et-badges.types.ts";
import type { Bloc } from "../textes/catalogue.types.ts";
import type { Consignes } from "../textes/consignes-du-modus.types.ts";
import type { Motif } from "../textes/motif.types.ts";

/** La fiche patient positive, et le titre que le prescripteur lit au-dessus. */
export type TexteDeLaFichePositive = {
  readonly titreDuPrescripteur: string;
  readonly titreDuPatient: string;
  /** Absente quand la trace n'établit aucun contexte, ni phrase de permission. */
  readonly raison?: string;
  readonly cartes: readonly CarteAffichee[];
  /**
   * Le mode d'un trajet en ligne régulière, en texte, avant la raison. Absent
   * pour un trajet terrestre : ses cartes disent son mode.
   */
  readonly modeDuTrajet?: string;
  /** La partie terrestre d'un trajet en ligne régulière, si elle est établie. */
  readonly partieTerrestre?: PartieTerrestre;
  readonly consignes: Consignes;
  readonly finance: Bloc;
  /** Les motifs que la raison affiche. */
  readonly motifs: readonly Motif[];
};

/** La partie terrestre : son mode en texte, puis les étapes de ce mode. */
export type PartieTerrestre = {
  readonly mode: string;
  readonly titre: string;
  readonly etapes: Consignes["etapes"];
};
