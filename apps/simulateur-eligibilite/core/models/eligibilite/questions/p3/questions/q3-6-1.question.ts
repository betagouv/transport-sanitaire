import { Evenements } from "../../p1/questions/evenements.service.ts";
import { given, question } from "../../question.ts";
import { avecUnDocument } from "../conditions/supports-du-complement.condition.ts";

export const Q3_6_1 = question
  .date(
    "Q3.6.1",
    "Quelle est la date de l’accident du travail, ou de la première constatation de la maladie professionnelle ?",
  )
  .boundsFrom(Evenements.jusquAujourdhui)
  .mattersWhile(
    avecUnDocument.and(given.cible("cible_situation_at_mp").isOui()),
  )
  .reminder(
    "Le transport est lié à un accident du travail ou à une maladie professionnelle : la case est déjà cochée.",
  );
