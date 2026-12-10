import { question } from "../../question.ts";
import { pmtOuDap } from "../conditions/supports-du-complement.condition.ts";
import { uneUrgenceHorsCentre15 } from "../conditions/urgence-hors-centre15.condition.ts";

export const Q3_5 = question
  .longText(
    "Q3.5",
    "Quelle précision faut-il apporter sur l’urgence déjà attestée ?",
  )
  .hint("La nature de l’urgence médicale attestée.")
  .whenMissing("Précisez l’urgence.")
  .mattersWhile(pmtOuDap.and(uneUrgenceHorsCentre15));
