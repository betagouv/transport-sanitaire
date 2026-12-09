import { uneUrgenceHorsCentre15 } from "../../questions/p3/conditions/urgence-hors-centre15.condition.ts";
import { given } from "../../questions/reponses.ts";
import type { Rubrique } from "./rubrique.types.ts";

export type Urgence = {
  readonly urgence_appel15: boolean;
  readonly urgence_autre: boolean;
};

export const URGENCE: Rubrique<Urgence> = {
  urgence_appel15: given.cible("cible_urgence_appel15").isOui(),
  urgence_autre: uneUrgenceHorsCentre15,
};
