// La forme des consignes d'une fiche patient positive : une introduction, et
// des étapes numérotées. `ConsignesDuModus` les tire du modus du catalogue.

import type { BlocDeConsigne } from "./blocs-de-consigne.types.ts";

export type Etape = {
  readonly numero: number;
  readonly titre: string;
  readonly blocs: readonly BlocDeConsigne[];
};

/** L'introduction d'une issue d'accord préalable : un titre et un sous-titre. */
export type Introduction = {
  readonly title: string;
  readonly subtitle: string;
};

export type Consignes = {
  readonly introduction: string;
  /** Les paragraphes du sous-titre de l'introduction, s'il y en a un. */
  readonly complement: readonly string[];
  readonly etapes: readonly Etape[];
};
