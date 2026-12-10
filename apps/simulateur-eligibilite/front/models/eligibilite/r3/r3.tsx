import { R3 as METIER } from "../../../../core/models/eligibilite/r3/r3.service";
import { ENDROITS } from "./documents";

export const R3 = {
  endroits: ENDROITS,
  Page: () => <p>{METIER.texte}</p>,
};
