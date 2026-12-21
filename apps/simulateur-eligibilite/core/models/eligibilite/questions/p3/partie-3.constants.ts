import { afterLock, page } from "../../../../socle/index.ts";
import { Q2_2_1_HTNM } from "../p2/questions/q2-2-1-htnm.question.ts";
import { given } from "../question.ts";
import { Q3_1_1 } from "./questions/q3-1-1.question.ts";
import { Q3_1_2 } from "./questions/q3-1-2.question.ts";
import { Q3_1_3 } from "./questions/q3-1-3.question.ts";
import { Q3_2 } from "./questions/q3-2.question.ts";
import { Q3_3 } from "./questions/q3-3.question.ts";
import {
  Q3_4_A,
  Q3_4_DISTANCE,
  Q3_4_NATURE,
} from "./questions/q3-4.question.ts";
import { Q3_5 } from "./questions/q3-5.question.ts";
import { Q3_6_1 } from "./questions/q3-6-1.question.ts";
import { Q3_7 } from "./questions/q3-7.question.ts";
import {
  Q3_8_HEBERGEMENT_ADRESSE,
  Q3_8_HEBERGEMENT_NOM,
  Q3_8_MATERNITE_ADRESSE,
  Q3_8_MATERNITE_NOM,
  Q3_8_NIVEAU,
} from "./questions/q3-8.question.ts";

export const COMPLEMENT = afterLock({
  id: "P3",
  title: "Informations permettant de compléter la prescription",
  pages: [
    page("P3/trajet", Q3_1_2, Q3_1_1, Q3_1_3),
    page(
      "P3/depart",
      Q3_2.categorie,
      Q3_2.nature,
      Q3_2.precision,
      Q3_2.nom,
      Q3_2.service,
      Q3_2.adresse,
    ).swapsAnswers(
      Q3_2.categorie,
      given.question(Q2_2_1_HTNM).answer().is("1_DOMICILE_HEBERGEMENT"),
      [Q3_2.nom, Q3_3.nom],
      [Q3_2.adresse, Q3_3.adresse],
    ),
    page(
      "P3/arrivee",
      Q3_3.categorie,
      Q3_3.usld,
      Q3_3.ehpad,
      Q3_3.nature,
      Q3_3.precision,
      Q3_3.nom,
      Q3_3.service,
      Q3_3.adresse,
    ),
    page("P3/soin", Q3_4_NATURE, Q3_4_DISTANCE, Q3_4_A),
    page("P3/urgence", Q3_5),
    page("P3/evenements", Q3_6_1),
    page("P3/exoneration", Q3_7),
    page(
      "P3/maternite",
      Q3_8_MATERNITE_NOM,
      Q3_8_MATERNITE_ADRESSE,
      Q3_8_NIVEAU,
      Q3_8_HEBERGEMENT_NOM,
      Q3_8_HEBERGEMENT_ADRESSE,
    ),
  ],
});
