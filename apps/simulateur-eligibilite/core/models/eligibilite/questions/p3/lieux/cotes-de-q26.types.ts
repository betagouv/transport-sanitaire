import type { NatureDeQ26 } from "../../p2/lieux/roles-des-lieux.types.ts";
import type { Categorie } from "./categories-du-lieu.constants.ts";
import type { Extremite } from "./roles-dans-le-sens.types.ts";

export type { NatureDeQ26 };

export type Placement = Extremite | "les_deux";

export type Repartition = { readonly [Nature in NatureDeQ26]?: Placement };

export type Choix = {
  readonly categories?: { readonly [Lieu in Extremite]?: Categorie };
  readonly cotes?: Repartition;
};
