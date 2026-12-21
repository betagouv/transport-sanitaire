import { Fait, unFait } from "../../../socle/index.ts";
import { given } from "./lectures-des-faits.ts";
import type { NiveauBariatrique } from "./noms.constants.ts";

const TRANCHE = given.question("Q1.3.bariatrique").answer();

export const niveauBariatriqueDeclare = unFait(
  "fait_niveau_bariatrique_declare",
).vaut(
  TRANCHE.compute((tranche): Fait<NiveauBariatrique> => {
    if (tranche.is("1_NIVEAU_1"))
      return Fait.valant("niveau_1", "Q1.3.bariatrique : « 1_NIVEAU_1 ».");
    if (tranche.is("2_NIVEAU_2"))
      return Fait.valant("niveau_2", "Q1.3.bariatrique : « 2_NIVEAU_2 ».");
    return Fait.inconnu<NiveauBariatrique>(
      "Aucune tranche de poids n'est déclarée.",
    );
  }),
);
