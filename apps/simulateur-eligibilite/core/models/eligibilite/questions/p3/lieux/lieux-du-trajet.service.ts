import type {
  GivenAnswers,
  ReadByObject,
  Reading,
} from "../../../../../socle/index.ts";
import { RolesDesLieux } from "../../p2/lieux/roles-des-lieux.service.ts";
import { Q2_2_5 } from "../../p2/questions/q2-2-5.question.ts";
import { CATEGORIES, type Categorie } from "./categories-du-lieu.constants.ts";
import { CategoriesDuLieu } from "./categories-du-lieu.service.ts";
import { CotesDeQ26 } from "./cotes-de-q26.service.ts";
import type { Choix, Lieu } from "./lieux-du-trajet.types.ts";
import { RolesDansLeSens } from "./roles-dans-le-sens.service.ts";
import type {
  Entrees,
  Etablie,
  Extremite,
  Nature,
} from "./roles-dans-le-sens.types.ts";

type NonEtablie = undefined;

type NonProuvee = undefined;

export class LieuxDuTrajet {
  static lieuDu(
    extremite: Extremite,
    entrees: Entrees,
    depart?: Categorie,
  ): Lieu {
    const etablie = natureEtablie(extremite, entrees);
    const nature =
      etablie?.nature ??
      CotesDeQ26.natureDeQ26Au(extremite, entrees, { categories: { depart } });
    if (nature !== undefined) {
      const categorie = CategoriesDuLieu.categorieDe(nature);
      return { etablie, nature, categories: [categorie], fixee: categorie };
    }
    const categories = categoriesPossibles(extremite, entrees, depart);
    const [seule] = categories;
    return {
      etablie,
      categories,
      fixee: categories.length === 1 ? seule : undefined,
    };
  }

  static natureDuLieuChoisi(
    extremite: Extremite,
    choix: Reading<Choix>,
  ): Reading<Nature | undefined> {
    return RolesDansLeSens.ENTREES_DES_LIEUX.computeWith(choix, (entrees, lu) =>
      natureDuLieu(extremite, entrees, lu),
    );
  }

  static lieuxContrairesAQ26(entrees: Entrees): boolean {
    return (
      RolesDesLieux.naturesDeQ26(entrees).length > 0 &&
      CotesDeQ26.repartitions(entrees, {}).length === 0
    );
  }

  static aLEtranger(
    extremite: Extremite,
    reponses: GivenAnswers<ReadByObject>,
  ): boolean {
    const lieu = extremite === "depart" ? "1_DEPART" : "2_ARRIVEE";
    return reponses.question(Q2_2_5).checked(lieu);
  }
}

function natureEtablie(
  extremite: Extremite,
  entrees: Entrees,
): Etablie | NonEtablie {
  return RolesDansLeSens.lieuxEtablis(entrees)[extremite];
}

function natureDuLieu(
  extremite: Extremite,
  entrees: Entrees,
  choix: Choix,
): Nature | NonProuvee {
  return (
    natureEtablie(extremite, entrees)?.nature ??
    CotesDeQ26.natureDeQ26Au(extremite, entrees, choix)
  );
}

function categoriesPossibles(
  extremite: Extremite,
  entrees: Entrees,
  depart: Categorie | undefined,
): Categorie[] {
  const autre =
    extremite === "arrivee"
      ? depart
      : LieuxDuTrajet.lieuDu("arrivee", entrees).fixee;
  const permises = RolesDansLeSens.naturesPermises(extremite, entrees).map(
    CategoriesDuLieu.categorieDe,
  );
  return (Object.keys(CATEGORIES) as Categorie[]).filter(
    (categorie) =>
      permises.includes(categorie) &&
      !(categorie === "1_DOMICILE" && autre === "1_DOMICILE") &&
      CotesDeQ26.repartitions(entrees, {
        categories: { depart, [extremite]: categorie },
      }).length > 0,
  );
}
