import type { Inconnu } from "../../question.types.ts";
import { NATURES_DU_LIEU, type Nature } from "./natures-du-lieu.constants.ts";
import type {
  Entrees,
  Extremite,
  NatureDeQ26,
} from "./roles-des-lieux.types.ts";
import { SituationsDesLieux } from "./situations-des-lieux.service.ts";
import type {
  Etablie,
  Lieux,
  Orientation,
  Role,
} from "./situations-des-lieux.types.ts";

type Etablies = { readonly depart?: Etablie; readonly arrivee?: Etablie };

export class RolesDesLieux {
  static lieuxEtablis(
    entrees: Entrees,
    orientation: Orientation | Inconnu,
  ): Etablies {
    const roles = SituationsDesLieux.rolesDesSituations(entrees, orientation);
    return {
      depart: etablieParmi(roles, "depart"),
      arrivee: etablieParmi(roles, "arrivee"),
    };
  }

  static desRolesContradictoires(
    entrees: Entrees,
    orientation: Orientation | Inconnu,
  ): boolean {
    const roles = SituationsDesLieux.rolesDesSituations(entrees, orientation);
    return (["depart", "arrivee"] as const).some((extremite) => {
      const admises = naturesDuLieu(roles, extremite);
      return admises !== undefined && admises.length === 0;
    });
  }

  static naturesPermises(
    extremite: Extremite,
    entrees: Entrees,
    orientation: Orientation | Inconnu,
  ): readonly Nature[] {
    const bornes = naturesDuLieu(
      SituationsDesLieux.rolesDesSituations(entrees, orientation),
      extremite,
    );
    return NATURES.filter(
      (nature) =>
        dansLeTransfert(nature, entrees) &&
        (bornes === undefined || bornes.includes(nature)),
    );
  }

  static naturesDeQ26(entrees: Entrees): NatureDeQ26[] {
    if (SituationsDesLieux.q26(entrees, "8_RADIOTHERAPIE")) return [];
    return [
      ...(SituationsDesLieux.q26(entrees, "6_USLD")
        ? (["4_USLD"] as const)
        : []),
      ...(SituationsDesLieux.q26(entrees, "7_EHPAD")
        ? (["3_EHPAD"] as const)
        : []),
    ];
  }
}

const NATURES = Object.keys(NATURES_DU_LIEU) as Nature[];
const ETABLISSEMENTS: readonly Nature[] = [
  "2_ETABLISSEMENT_DE_SANTE",
  "3_EHPAD",
  "4_USLD",
];
const LIEUX_DE_RADIOTHERAPIE: readonly Nature[] = [
  "2_ETABLISSEMENT_DE_SANTE",
  "7_CABINET",
];

type SansBorne = undefined;

type NonEtablie = undefined;

function etablieParmi(
  roles: readonly Lieux[],
  extremite: Extremite,
): Etablie | NonEtablie {
  return roles
    .map((lieux) => lieux[extremite])
    .find((role): role is Etablie => role !== undefined && "nature" in role);
}

function naturesDuLieu(
  roles: readonly Lieux[],
  extremite: Extremite,
): readonly Nature[] | SansBorne {
  return roles
    .map((lieux) => lieux[extremite])
    .filter((role): role is Role => role !== undefined)
    .map(naturesDuRole)
    .reduce<readonly Nature[] | SansBorne>(
      (admises, natures) =>
        admises === undefined
          ? natures
          : admises.filter((nature) => natures.includes(nature)),
      undefined,
    );
}

function naturesDuRole(role: Role): readonly Nature[] {
  return "nature" in role ? [role.nature] : role.natures;
}

function dansLeTransfert(nature: Nature, entrees: Entrees): boolean {
  if (SituationsDesLieux.q26(entrees, "8_RADIOTHERAPIE"))
    return LIEUX_DE_RADIOTHERAPIE.includes(nature);
  if (entrees.transfert.is("1_TRANSFERT"))
    return ETABLISSEMENTS.includes(nature);
  return true;
}
