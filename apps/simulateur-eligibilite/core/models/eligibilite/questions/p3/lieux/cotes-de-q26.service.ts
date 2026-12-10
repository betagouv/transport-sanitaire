import { RolesDesLieux } from "../../p2/lieux/roles-des-lieux.service.ts";
import { CategoriesDuLieu } from "./categories-du-lieu.service.ts";
import type {
  Choix,
  NatureDeQ26,
  Placement,
  Repartition,
} from "./cotes-de-q26.types.ts";
import { RolesDansLeSens } from "./roles-dans-le-sens.service.ts";
import type { Entrees, Extremite } from "./roles-dans-le-sens.types.ts";

type PasCertaine = undefined;

export class CotesDeQ26 {
  static repartitions(entrees: Entrees, choix: Choix): Repartition[] {
    return RolesDesLieux.naturesDeQ26(entrees).reduce<Repartition[]>(
      (partielles, nature) =>
        partielles.flatMap((partielle) =>
          candidats(nature, entrees, choix)
            .filter((placement) => !dejaOccupe(partielle, placement))
            .map((placement) => ({ ...partielle, [nature]: placement })),
        ),
      [{}],
    );
  }

  static placementsPossibles(
    nature: NatureDeQ26,
    entrees: Entrees,
    choix: Choix,
  ): Placement[] {
    const vus = CotesDeQ26.repartitions(entrees, choix).map((r) => r[nature]);
    return PLACEMENTS.filter((placement) => vus.includes(placement));
  }

  static natureDeQ26Au(
    extremite: Extremite,
    entrees: Entrees,
    choix: Choix,
  ): NatureDeQ26 | PasCertaine {
    const toutes = CotesDeQ26.repartitions(entrees, choix);
    return RolesDesLieux.naturesDeQ26(entrees).find(
      (nature) =>
        toutes.length > 0 &&
        toutes.every((r) => extremitesDe(r[nature]).includes(extremite)),
    );
  }
}

const EXTREMITES = ["depart", "arrivee"] as const;

const PLACEMENTS: readonly Placement[] = [...EXTREMITES, "les_deux"];

function extremitesDe(placement: Placement | undefined): Extremite[] {
  if (placement === undefined) return [];
  return placement === "les_deux" ? [...EXTREMITES] : [placement];
}

function dejaOccupe(partielle: Repartition, placement: Placement): boolean {
  const pris = Object.values(partielle).flatMap(extremitesDe);
  return extremitesDe(placement).some((extremite) => pris.includes(extremite));
}

function candidats(
  nature: NatureDeQ26,
  entrees: Entrees,
  { categories = {}, cotes = {} }: Choix,
): Placement[] {
  const etablis = RolesDansLeSens.lieuxEtablis(entrees);
  const acquis = EXTREMITES.filter((e) => etablis[e]?.nature === nature);
  const permis = (acquis.length > 0 ? acquis : [...EXTREMITES]).filter(
    (extremite) =>
      [undefined, CategoriesDuLieu.categorieDe(nature)].includes(
        categories[extremite],
      ) && RolesDansLeSens.naturesPermises(extremite, entrees).includes(nature),
  );
  const placements: Placement[] =
    acquis.length === 2 && permis.length === 2
      ? ["les_deux"]
      : permis.length === 2
        ? [...permis, "les_deux"]
        : permis;
  return placements.filter(
    (placement) => cotes[nature] === undefined || cotes[nature] === placement,
  );
}
