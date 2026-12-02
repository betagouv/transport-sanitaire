// Le catalogue des textes de R2, que l'éditeur livre à côté de ses règles
// (`rules/catalogue-resultats.json`). Il vit dans son module pour se charger à
// la demande (`R2.catalogue`) par un import statique : le serveur de dev de
// Vite sert un JSON en JavaScript, et le navigateur refuse alors un `import()`
// qui porte l'attribut `type: "json"`. L'affectation vérifie sa forme.

import catalogue from "../../rules/catalogue-resultats.json" with {
  type: "json",
};
import type { CatalogueResultats } from "./catalogue.types.ts";

export const CATALOGUE: CatalogueResultats = catalogue;
