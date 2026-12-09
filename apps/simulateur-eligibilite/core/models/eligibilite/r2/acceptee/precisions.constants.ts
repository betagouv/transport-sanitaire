import type { Reading } from "../../../../socle/index.ts";
import {
  type Entrees,
  PrecisionsFactory,
} from "../textes/precisions.factory.ts";
import type { NonProuve, Precisions } from "../textes/precisions.types.ts";

export const PRECISIONS_DE_LA_FICHE_POSITIVE: Reading<Precisions> =
  PrecisionsFactory.lues(
    "soins",
    "dialyse",
    "memeDeplacement",
    "sejourReel",
    "autreCadre",
  ).compute((entrees) => ({
    ...PrecisionsFactory.cle("hospitalisation", hospitalisation(entrees)),
    ...PrecisionsFactory.cle("atmp", atmp(entrees)),
  }));

function seancesRetenues({
  soins,
  dialyse,
  memeDeplacement,
}: Pick<Entrees, "soins" | "dialyse" | "memeDeplacement">): readonly string[] {
  const seances = [
    soins.checked("3_CHIMIOTHERAPIE") && "CH",
    soins.checked("4_RADIOTHERAPIE") && "RA",
    soins.checked("5_DIALYSE") && dialyse.is("1_OUI") && "HE",
  ].filter((seance) => seance !== false);
  return seances.length >= 2 && !memeDeplacement.is("1_OUI") ? [] : seances;
}

function hospitalisation(
  entrees: Pick<
    Entrees,
    "soins" | "dialyse" | "memeDeplacement" | "sejourReel"
  >,
): string | NonProuve {
  const seances = seancesRetenues(entrees);
  if (!entrees.sejourReel && seances.length === 0) return undefined;
  return [entrees.sejourReel ? "H-SEJOUR" : "H-SEANCE", ...seances].join("-");
}

function atmp({ autreCadre }: Pick<Entrees, "autreCadre">): "ATMP" | NonProuve {
  return autreCadre.checked("1_ATMP") ? "ATMP" : undefined;
}
