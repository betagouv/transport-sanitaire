import { question } from "../../question.ts";
import {
  unEngagementMaternite,
  unHebergementDuDispositif,
} from "../conditions/engagement-maternite.condition.ts";
import { Q3_2 } from "./q3-2.question.ts";
import { Q3_3 } from "./q3-3.question.ts";

const unLieuHeberge = Q3_2.htnm.or(Q3_3.htnm);

const unHebergementDistinct = unHebergementDuDispositif.and(
  unLieuHeberge.not(),
);

export const Q3_8_MATERNITE_NOM = question
  .text("Q3.8.maternite.nom", "Nom de la maternité")
  .mattersWhile(unEngagementMaternite);

export const Q3_8_MATERNITE_ADRESSE = question
  .address("Q3.8.maternite.adresse", "Adresse de la maternité")
  .mattersWhile(unEngagementMaternite);

export const Q3_8_NIVEAU = question
  .singleChoice(
    "Q3.8.niveau",
    "Quel niveau de maternité est requis pour cette patiente ?",
  )
  .possibleAnswers({
    "1_TYPE_I":
      "Type I — soins obstétricaux et accueil du nouveau-né sans unité de néonatologie.",
    "2_TYPE_IIA": "Type IIA — unité de néonatologie.",
    "3_TYPE_IIB": "Type IIB — néonatologie avec soins intensifs.",
    "4_TYPE_III": "Type III — réanimation néonatale.",
  })
  .mattersWhile(unEngagementMaternite);

export const Q3_8_HEBERGEMENT_NOM = question
  .text("Q3.8.hebergement.nom", "Nom de l’hébergement")
  .mattersWhile(unHebergementDistinct);

export const Q3_8_HEBERGEMENT_ADRESSE = question
  .address("Q3.8.hebergement.adresse", "Adresse de l’hébergement")
  .mattersWhile(unHebergementDistinct);
