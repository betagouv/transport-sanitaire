import { type AnswerOf, Reading } from "../../../../../socle/index.ts";
import type { Inconnu } from "../../question.types.ts";
import { given } from "../../reponses.ts";
import type { Q2_6 } from "../questions/q2-6.question.ts";
import { NATURES_DU_LIEU, type Nature } from "./natures-du-lieu.constants.ts";
import type { Entrees, Extremite, Lues } from "./roles-des-lieux.types.ts";
import type {
  Bornee,
  Etablie,
  Lieux,
  Orientation,
  Role,
} from "./situations-des-lieux.types.ts";

const DOMICILE_DU_COUPLE = "1_DOMICILE";
const HTNM_DU_COUPLE = "5_HEBERGEMENT_NON_MEDICALISE";
const PAIRES_DU_COUPLE = [DOMICILE_DU_COUPLE, HTNM_DU_COUPLE] as const;
const RAPPELS_DU_COUPLE = {
  [DOMICILE_DU_COUPLE]: "Le domicile du patient",
  [HTNM_DU_COUPLE]: "L’hébergement temporaire non médicalisé",
} as const;

export type NatureDuCouple = keyof typeof RAPPELS_DU_COUPLE;

type SansRole = undefined;

type HorsCouple = undefined;

export class SituationsDesLieux {
  static lectureDesSituations(
    lue: Lues["situations"],
  ): Reading<Entrees["situations"]> {
    const answer = given.question(lue).answer();
    const reads = answer
      .checked("1_HOSPITALISATION")
      .reads.with(answer.checked("10_RETOUR_PENITENTIAIRE").reads);
    return new Reading(
      reads,
      (context) => context.answer(lue.id) as unknown as Entrees["situations"],
    );
  }

  static rolesDesSituations(
    entrees: Entrees,
    orientation: Orientation | Inconnu,
  ): Lieux[] {
    return SITUATIONS.map((situation) => situation(entrees, orientation));
  }

  static q26(
    entrees: Entrees,
    possibleAnswer: AnswerOf<typeof Q2_6>[number],
  ): boolean {
    return entrees.contexte.checked(possibleAnswer);
  }

  static roleDuCouple(nature: NatureDuCouple): Etablie {
    return { nature, rappel: RAPPELS_DU_COUPLE[nature] };
  }
}

const ETABLISSEMENT = "2_ETABLISSEMENT_DE_SANTE";
const DOMICILE_HAD: Etablie = {
  nature: "1_DOMICILE",
  rappel: "Le domicile, pour l’admission en Hospitalisation à Domicile (HAD)",
};
const LIEUX_DE_VIE: readonly Nature[] = [
  "1_DOMICILE",
  "3_EHPAD",
  "5_HEBERGEMENT_NON_MEDICALISE",
  "8_AUTRE_LIEU",
];

type Situation = (
  entrees: Entrees,
  orientation: Orientation | Inconnu,
) => Lieux;

const SITUATIONS: readonly Situation[] = [
  hospitalisation,
  (entrees) =>
    SituationsDesLieux.q26(entrees, "10_ADMISSION_HAD") ? admissionEnHad() : {},
  radiotherapie,
  (entrees) => (retourPenitentiaire(entrees) ? versLaPrison() : {}),
  permission,
  deplacementPendantLeSejour,
  soinsPendantLaHad,
  hebergement,
  departDeQ213,
  dialyse,
];

function hospitalisation(entrees: Entrees): Lieux {
  const sousType = entrees.sousType;
  if (sousType.is("1_ENTREE"))
    return {
      arrivee: hopital(entrees, "L’établissement de santé où le patient entre"),
    };
  if (sousType.is("2_SORTIE"))
    return { depart: hopital(entrees, "L’établissement de santé quitté") };
  if (!sousType.is("3_ADMISSION_HAD")) return {};
  return sejourEnEtablissement(entrees)
    ? {
        depart: hopital(entrees, "L’établissement de santé quitté"),
        arrivee: DOMICILE_HAD,
      }
    : { arrivee: DOMICILE_HAD };
}

function admissionEnHad(): Lieux {
  return {
    depart: {
      nature: ETABLISSEMENT,
      rappel: "L’établissement de santé quitté",
    },
    arrivee: DOMICILE_HAD,
  };
}

function radiotherapie(
  entrees: Entrees,
  orientation: Orientation | Inconnu,
): Lieux {
  if (!SituationsDesLieux.q26(entrees, "8_RADIOTHERAPIE")) return {};
  const origine: Etablie = {
    nature: ETABLISSEMENT,
    rappel: "L’établissement d’origine du transfert",
  };
  return orientation === "retour" ? { arrivee: origine } : { depart: origine };
}

function versLaPrison(): Lieux {
  return {
    arrivee: {
      nature: "6_ETABLISSEMENT_PENITENTIAIRE",
      rappel: "L’établissement pénitentiaire où le patient retourne",
    },
  };
}

function permission(
  entrees: Entrees,
  orientation: Orientation | Inconnu,
): Lieux {
  const acquise = entrees.enPermission.is("1_OUI");
  if (!acquise || orientation === undefined) return {};
  const etablissement = hopital(
    entrees,
    "L’établissement de santé où le patient séjourne",
  );
  if (retourPenitentiaire(entrees))
    return {
      depart: etablissement,
      arrivee: { natures: [...LIEUX_DE_VIE, "6_ETABLISSEMENT_PENITENTIAIRE"] },
    };
  const lieuDeVie: Bornee = { natures: LIEUX_DE_VIE };
  return orientation === "retour"
    ? { depart: lieuDeVie, arrivee: etablissement }
    : { depart: etablissement, arrivee: lieuDeVie };
}

function deplacementPendantLeSejour(
  entrees: Entrees,
  orientation: Orientation | Inconnu,
): Lieux {
  const autre = entrees.transfert.is("2_AUTRE_DEPLACEMENT");
  if (!autre || !sejourEnEtablissement(entrees)) return {};
  if (SituationsDesLieux.q26(entrees, "10_ADMISSION_HAD")) return {};
  if (orientation === undefined) return {};
  const sejour = hopital(
    entrees,
    "L’établissement de santé où le patient séjourne",
  );
  return orientation === "retour" ? { arrivee: sejour } : { depart: sejour };
}

function soinsPendantLaHad(
  entrees: Entrees,
  orientation: Orientation | Inconnu,
): Lieux {
  const enHad =
    entrees.situations.checked("1_HOSPITALISATION") &&
    entrees.sejour.is("2_HAD");
  if (!enHad || orientation === undefined) return {};
  const domicile: Etablie = {
    nature: "1_DOMICILE",
    rappel: "Le domicile, pendant l’Hospitalisation à Domicile (HAD)",
  };
  return orientation === "retour"
    ? { arrivee: domicile }
    : { depart: domicile };
}

function hebergement(
  entrees: Entrees,
  orientation: Orientation | Inconnu,
): Lieux {
  if (entrees.couple.value !== "1_DOMICILE_HEBERGEMENT") return {};
  const autres = SITUATIONS.filter(
    (situation) => situation !== hebergement,
  ).map((situation) => situation(entrees, orientation));
  const depart = natureUniqueDuCouple(naturesDesAutres(autres, "depart"));
  const arrivee = natureUniqueDuCouple(naturesDesAutres(autres, "arrivee"));
  if (depart && arrivee) {
    return {
      depart: SituationsDesLieux.roleDuCouple(depart),
      arrivee: SituationsDesLieux.roleDuCouple(arrivee),
    };
  }
  if (depart) {
    return {
      depart: SituationsDesLieux.roleDuCouple(depart),
      arrivee: SituationsDesLieux.roleDuCouple(opposeeDuCouple(depart)),
    };
  }
  if (arrivee) {
    return {
      depart: SituationsDesLieux.roleDuCouple(opposeeDuCouple(arrivee)),
      arrivee: SituationsDesLieux.roleDuCouple(arrivee),
    };
  }
  return {
    depart: { natures: [...PAIRES_DU_COUPLE] },
    arrivee: { natures: [...PAIRES_DU_COUPLE] },
  };
}

function naturesDesAutres(
  roles: readonly Lieux[],
  extremite: Extremite,
): readonly Nature[] | SansRole {
  const lues = roles
    .map((role) => role[extremite])
    .filter((role): role is Role => role !== undefined)
    .map((role) => ("nature" in role ? [role.nature] : role.natures));
  const [premier, ...autres] = lues;
  if (!premier) return undefined;
  return autres.reduce<readonly Nature[]>(
    (admises, natures) => admises.filter((nature) => natures.includes(nature)),
    premier,
  );
}

function natureUniqueDuCouple(
  natures: readonly Nature[] | undefined,
): NatureDuCouple | HorsCouple {
  if (natures?.length !== 1) return undefined;
  const [nature] = natures;
  return nature === DOMICILE_DU_COUPLE || nature === HTNM_DU_COUPLE
    ? nature
    : undefined;
}

export function opposeeDuCouple(nature: NatureDuCouple): NatureDuCouple {
  return nature === DOMICILE_DU_COUPLE ? HTNM_DU_COUPLE : DOMICILE_DU_COUPLE;
}

function departDeQ213(entrees: Entrees): Lieux {
  const depart = entrees.departDeLEntree.value;
  if (depart === undefined) return {};
  const nature = depart === "7_AUTRE_LIEU" ? "8_AUTRE_LIEU" : depart;
  return { depart: { nature, rappel: NATURES_DU_LIEU[nature] } };
}

function dialyse(entrees: Entrees, orientation: Orientation | Inconnu): Lieux {
  if (!entrees.soins.checked("5_DIALYSE")) return {};
  const centre: Etablie = {
    nature: ETABLISSEMENT,
    rappel: "Le centre de dialyse",
  };
  return orientation === "retour" ? { depart: centre } : { arrivee: centre };
}

function hopital(entrees: Entrees, rappel: string): Role {
  return SituationsDesLieux.q26(entrees, "6_USLD")
    ? { natures: [ETABLISSEMENT, "4_USLD"] }
    : { nature: ETABLISSEMENT, rappel };
}

function sejourEnEtablissement(entrees: Entrees): boolean {
  return (
    entrees.situations.checked("1_HOSPITALISATION") &&
    (entrees.sejour.is("1_ETABLISSEMENT") || entrees.sousType.is("2_SORTIE"))
  );
}

function retourPenitentiaire({ situations }: Entrees): boolean {
  return situations.checked("10_RETOUR_PENITENTIAIRE");
}
