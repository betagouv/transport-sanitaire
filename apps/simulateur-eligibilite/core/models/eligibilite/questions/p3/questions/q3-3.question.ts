import { LieuFactory } from "./lieu.factory.ts";
import { Q3_2 } from "./q3-2.question.ts";

export const Q3_3 = LieuFactory.dArrivee(
  {
    categorie: "Quel est le lieu d’arrivée ?",
    adresse: "Adresse du lieu d’arrivée",
    rappel: "Lieu d’arrivée",
  },
  Q3_2,
);
