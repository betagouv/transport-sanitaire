import type { Categorie } from "./categories-du-lieu.constants.ts";
import type { Choix } from "./cotes-de-q26.types.ts";
import type { Etablie, Extremite, Nature } from "./roles-dans-le-sens.types.ts";

export type { Choix, Extremite };

export type Lieu = {
  readonly etablie?: Etablie;
  readonly nature?: Nature;
  readonly categories: readonly Categorie[];
  readonly fixee?: Categorie;
};
