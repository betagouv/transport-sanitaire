// Les lectures des réponses du modèle de démonstration (`reponses.types.ts`) :
// les faits, l'écran et les seeds les lisent par identifiant, avec `given`.

import { ReadingFactory } from "../../../socle/index.ts";
import type { Cibles } from "../cibles/noms.types.ts";
import type { Faits } from "../faits/noms.constants.ts";
import type { Questions } from "./reponses.types.ts";

/** Les entrées des lectures du modèle, une question lue par identifiant. */
export const given = new ReadingFactory<Questions, Faits, Cibles>();
