import type { Reading } from "../../../../socle/index.ts";
import {
  type Entrees,
  PrecisionsFactory,
} from "../textes/precisions.factory.ts";
import type { NonProuve, Precisions } from "../textes/precisions.types.ts";

export const PRECISIONS_DE_LA_FICHE_NEGATIVE: Reading<Precisions> =
  PrecisionsFactory.lues(
    "motif",
    "dialyse",
    "appareil",
    "serie",
    "soins",
    "lienAld",
  ).compute((entrees) => ({
    ...PrecisionsFactory.cle("careFamily", familleDeSoin(entrees)),
    ...PrecisionsFactory.cle("dialysisType", typeDeDialyse(entrees)),
    ...PrecisionsFactory.cle("deviceCategory", categorieDAppareil(entrees)),
    ...PrecisionsFactory.cle("repeatedTripsPlanned", seriePrevue(entrees)),
    ...aldDeQ13(entrees),
  }));

const FAMILLES_DE_SOIN = [1, 2, 3, 4, 5, 6, 7, 14, 15];

function familleDeSoin({ motif }: Pick<Entrees, "motif">): number | NonProuve {
  if (!motif.hasAnswer()) return undefined;
  const numero = Number.parseInt(motif.value, 10);
  return FAMILLES_DE_SOIN.includes(numero) ? numero : undefined;
}

function typeDeDialyse({
  dialyse,
}: Pick<Entrees, "dialyse">): Precisions["dialysisType"] {
  return dialyse.is("2_AUTRE_DIALYSE") ? "non-hemodialyse" : undefined;
}

function categorieDAppareil({
  appareil,
}: Pick<Entrees, "appareil">): "hors-categories" | NonProuve {
  return appareil.is("4_AUTRE") ? "hors-categories" : undefined;
}

function seriePrevue({ serie }: Pick<Entrees, "serie">): true | NonProuve {
  return serie.is("1_OUI") ? true : undefined;
}

function aldDeQ13({
  soins,
  lienAld,
}: Pick<Entrees, "soins" | "lienAld">): Pick<
  Precisions,
  "aldRecognized" | "aldRelated"
> {
  if (!soins.checked("2_ALD")) return {};
  if (lienAld.is("1_LIEN_DIRECT"))
    return { aldRecognized: true, aldRelated: true };
  if (lienAld.is("2_SANS_LIEN_DIRECT"))
    return { aldRecognized: true, aldRelated: false };
  return { aldRecognized: true };
}
