import { given } from "../../question.ts";
import { Q2_1_G } from "../questions/q2-1.question.ts";
import { Q2_2_1 } from "../questions/q2-2-1.question.ts";
import { Q2_2_1_CADRE } from "../questions/q2-2-1-cadre.question.ts";

const unSejourCoche = given
  .question(Q2_2_1)
  .answer()
  .checked("1_HOSPITALISATION");
const uneSortie = given.question(Q2_1_G).answer().is("2_SORTIE");
const cadre = given.question(Q2_2_1_CADRE).answer();

export const unSejourEnHad = unSejourCoche.and(cadre.is("2_HAD"));

export const unSejourEnEtablissement = unSejourCoche.and(
  cadre.is("1_ETABLISSEMENT").or(uneSortie),
);
