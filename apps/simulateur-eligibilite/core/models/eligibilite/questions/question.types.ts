// Ce que les questions du modèle partagent, hors de leurs constructeurs
// (`question.ts`).

import type { QuestionContext, ReadByObject } from "../../../socle/index.ts";
import type { Cibles } from "../cibles/noms.constants.ts";
import type { Faits } from "../faits/noms.constants.ts";

/** La réponse qui le dirait n'est pas donnée : on ne le sait pas encore. */
export type Inconnu = undefined;

/** Ce que lit une condition déclarée hors de son constructeur. */
export type Context = QuestionContext<ReadByObject, Cibles, Faits>;
