import { Fait, unFait } from "../../../socle/index.ts";
import { BOISSON } from "./lectures-des-faits.ts";

export const boissonChoisie = unFait("boisson_choisie").vaut(
  BOISSON.compute((boisson) =>
    boisson.hasAnswer()
      ? Fait.valant(boisson.value, `boisson : « ${boisson.value} »`)
      : Fait.inconnu<string>("Aucune boisson n'est encore validée."),
  ),
);
