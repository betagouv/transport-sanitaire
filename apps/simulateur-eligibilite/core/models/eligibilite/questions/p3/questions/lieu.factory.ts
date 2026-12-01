// Les questions d'un lieu du trajet, départ (Q3.2) ou arrivée (Q3.3)
// (QST-LIEUX-TROIS-CATEGORIES-20261105) : sa catégorie, sur la page d'arrivée
// le côté de l'USLD ou de l'EHPAD de Q2.6, puis la nature d'un autre lieu, le
// nom, le service, l'adresse. Ce que P2 établit se rappelle sans se redemander
// (`lieux/lieux-du-trajet.service.ts`). Aucune distance ne se compare aux
// adresses.

import type {
  AddressData,
  Answered,
  Condition,
  Reading,
} from "../../../../../socle/index.ts";
import { NATURES_DU_LIEU } from "../../p2/lieux/natures-du-lieu.constants.ts";
import { given } from "../../question.ts";
import type { Context as Contexte } from "../../question.types.ts";
import {
  CATEGORIES,
  type Categorie,
} from "../lieux/categories-du-lieu.constants.ts";
import { CategoriesDuLieu } from "../lieux/categories-du-lieu.service.ts";
import type { NonChoisie } from "../lieux/categories-du-lieu.types.ts";
import { LieuxDuTrajet } from "../lieux/lieux-du-trajet.service.ts";
import type { Choix, Extremite, Lieu } from "../lieux/lieux-du-trajet.types.ts";
import { RolesDansLeSens } from "../lieux/roles-dans-le-sens.service.ts";
import { ChampsDuLieuFactory } from "./champs-du-lieu.factory.ts";
import type { Etat, Rappel } from "./champs-du-lieu.types.ts";
import { CotesDuLieuFactory } from "./cotes-du-lieu.factory.ts";
import type { Libelles } from "./lieu.types.ts";

export class LieuFactory {
  /** Le lieu de départ : ses questions, et ce que l'arrivée en lit. */
  static deDepart(libelles: Libelles) {
    const lieu = RolesDansLeSens.ENTREES_DES_LIEUX.compute((entrees) =>
      LieuxDuTrajet.lieuDu("depart", entrees),
    );
    const categorie = ChampsDuLieuFactory.categorie(
      "depart",
      libelles.categorie,
      lieu,
    );
    const lecture = lectureDu(categorie, (contexte) =>
      LieuxDuTrajet.lieuDu(
        "depart",
        RolesDansLeSens.entreesDe(contexte.answers),
      ),
    );
    const categorieDuLieu = categorieRetenue(lieu, categorie);
    const choix = categorieDuLieu.compute(
      (depart): Choix => ({ categories: { depart } }),
    );
    return {
      categorie,
      ...champsDuLieu("depart", libelles, choix, lecture),
      categorieDuLieu,
      categorieLue: lecture.categorieLue,
    };
  }

  /**
   * Le lieu d'arrivée, après le départ, dont il lit la catégorie et l'adresse.
   * Sa page porte le côté de l'USLD et de l'EHPAD, une fois les deux catégories
   * connues.
   */
  static dArrivee(
    libelles: Libelles,
    depart: ReturnType<typeof LieuFactory.deDepart>,
  ) {
    const lieu = RolesDansLeSens.ENTREES_DES_LIEUX.computeWith(
      depart.categorieDuLieu,
      (e, d) => LieuxDuTrajet.lieuDu("arrivee", e, d),
    );
    const categorie = ChampsDuLieuFactory.categorie(
      "arrivee",
      libelles.categorie,
      lieu,
    );
    const lecture = lectureDeLArrivee(categorie, depart);
    const categorieDuLieu = categorieRetenue(lieu, categorie);
    const cotes = cotesDeLArrivee(depart, categorie, categorieDuLieu);
    const champs = champsDuLieu("arrivee", libelles, cotes.choix, lecture);
    return {
      categorie,
      usld: cotes.usld,
      ehpad: cotes.ehpad,
      ...champs,
      adresse: champs.adresse.inconsistentWhen(
        memeAdresseQue(depart.adresse, champs.adresse),
        "Le départ et l’arrivée ont la même adresse : ce trajet n’existe pas. Corrigez l’une des deux.",
      ),
      categorieDuLieu,
      choix: cotes.choix,
    };
  }
}

// ---- implémentation ----

// L'arrivée lue dans un contexte : elle tient compte de la catégorie du départ.
function lectureDeLArrivee(
  categorie: ReturnType<typeof ChampsDuLieuFactory.categorie>,
  depart: ReturnType<typeof LieuFactory.deDepart>,
): Lecture {
  return lectureDu(categorie, (contexte) =>
    LieuxDuTrajet.lieuDu(
      "arrivee",
      RolesDansLeSens.entreesDe(contexte.answers),
      depart.categorieLue(contexte),
    ),
  );
}

// Les côtés de l'USLD et de l'EHPAD, une fois les deux catégories connues.
// Ils précèdent les champs de la catégorie choisie, dans son panneau : ils
// disent la nature du lieu.
function cotesDeLArrivee(
  depart: ReturnType<typeof LieuFactory.deDepart>,
  categorie: ReturnType<typeof ChampsDuLieuFactory.categorie>,
  categorieDuLieu: Reading<Categorie | NonChoisie>,
) {
  const { usld, ehpad, choix } = CotesDuLieuFactory.cotesDesStructures(
    depart.categorieDuLieu.computeWith(
      categorieDuLieu,
      (d, arrivee): Choix => ({ categories: { depart: d, arrivee } }),
    ),
  );
  return {
    usld: usld
      .shownUnder(categorie, STRUCTURE)
      .shownUnder(categorie, AUTRE_LIEU),
    ehpad: ehpad
      .shownUnder(categorie, STRUCTURE)
      .shownUnder(categorie, AUTRE_LIEU),
    choix,
  };
}

// Ce que les champs lisent du lieu dans un contexte.
type Lecture = {
  readonly categorie: ReturnType<typeof ChampsDuLieuFactory.categorie>;
  readonly lire: (contexte: Contexte) => Lieu;
  readonly categorieLue: (contexte: Contexte) => Categorie | NonChoisie;
};

// Les champs après la catégorie. La nature du lieu tient compte de ce que les
// catégories et les côtés ont dit. Ceux d'une structure ou d'un autre lieu
// s'affichent dans le panneau de la catégorie choisie ; l'adresse, commune
// aux trois, reste dessous (NAV-PANNEAUX-20261116). Une catégorie fixée ne se
// choisit pas : ses champs se posent à leur rang.
function champsDuLieu<E extends Extremite>(
  extremite: E,
  libelles: Libelles,
  choix: Reading<Choix>,
  lecture: Lecture,
) {
  const etat = etatDu(extremite, choix);
  const sur = (champ: Champ) => rappelSur(champ, lecture, libelles.rappel);
  const { categorie } = lecture;
  const nature = ChampsDuLieuFactory.nature(
    extremite,
    etat,
    sur("nature"),
  ).shownUnder(categorie, AUTRE_LIEU);
  const htnm = etat.nature
    .compute((n) => n === "5_HEBERGEMENT_NON_MEDICALISE")
    .or(given.question(nature).answer().is("1_HTNM"));
  return {
    nature,
    precision: ChampsDuLieuFactory.precision(
      extremite,
      etat,
      nature,
      sur("nature"),
    ).shownUnder(categorie, AUTRE_LIEU),
    ...nomEtService(extremite, { ...etat, htnm }, lecture, sur("nom")),
    adresse: ChampsDuLieuFactory.adresse(
      extremite,
      libelles.adresse,
      sur("adresse"),
    ),
    natureDuLieu: etat.nature,
    htnm,
  };
}

// Le nom et le service, dans le panneau de leur catégorie.
function nomEtService<E extends Extremite>(
  extremite: E,
  etat: Etat & { readonly htnm: Condition },
  lecture: Lecture,
  rappel: Rappel,
) {
  const { categorie } = lecture;
  return {
    nom: ChampsDuLieuFactory.nom(extremite, etat, lecture, rappel)
      .shownUnder(categorie, STRUCTURE)
      .shownUnder(categorie, AUTRE_LIEU),
    service: ChampsDuLieuFactory.service(extremite, etat).shownUnder(
      categorie,
      STRUCTURE,
    ),
  };
}

// Ce que les champs savent du lieu, d'après les catégories et les côtés.
function etatDu(extremite: Extremite, choix: Reading<Choix>): Etat {
  return {
    categorie: choix.compute(({ categories }) => categories?.[extremite]),
    nature: LieuxDuTrajet.natureDuLieuChoisi(extremite, choix),
  };
}

// Les catégories qui ouvrent un panneau.
const STRUCTURE = "2_STRUCTURE_DE_SOINS";
const AUTRE_LIEU = "3_AUTRE_LIEU";

// Le champ qui porte le rappel : le premier que la catégorie pose.
type Champ = "nature" | "nom" | "adresse";

// Le rappel ne vaut que pour une catégorie certaine : ce que P2 établit, sinon
// la nature que Q2.6 place, sinon la catégorie seule possible.
function rappelSur(champ: Champ, { lire }: Lecture, label: string): Rappel {
  return (contexte) => {
    const lieu = lire(contexte);
    if (lieu.fixee === undefined || premierChamp(lieu) !== champ)
      return undefined;
    const value =
      lieu.etablie?.rappel ??
      (lieu.nature ? NATURES_DU_LIEU[lieu.nature] : CATEGORIES[lieu.fixee]);
    return [{ label, value }];
  };
}

function premierChamp({ fixee, nature }: Lieu): Champ {
  if (fixee === "1_DOMICILE") return "adresse";
  if (
    fixee === "3_AUTRE_LIEU" &&
    CategoriesDuLieu.natureEnLettres(nature) === undefined
  )
    return "nature";
  return "nom";
}

// La catégorie fixée, sinon celle que la question donne.
function categorieRetenue(
  lieu: Reading<Lieu>,
  categorie: ReturnType<typeof ChampsDuLieuFactory.categorie>,
): Reading<Categorie | NonChoisie> {
  return lieu.computeWith(
    given.question(categorie).answer(),
    (lu, reponse) => lu.fixee ?? reponse.value,
  );
}

// Le lieu lu dans un contexte, et sa catégorie : fixée, sinon répondue.
function lectureDu(
  categorie: ReturnType<typeof ChampsDuLieuFactory.categorie>,
  lire: Lecture["lire"],
): Lecture {
  return {
    categorie,
    lire,
    categorieLue: (contexte) =>
      lire(contexte).fixee ?? contexte.answers.question(categorie).value,
  };
}

// Le départ et l'arrivée ont la même adresse.
function memeAdresseQue(
  depart: Answered<AddressData>,
  arrivee: Answered<AddressData>,
): Condition {
  return given
    .question(depart)
    .answer()
    .computeWith(given.question(arrivee).answer(), (a, b) =>
      Boolean(a.value && b.value && memeAdresse(a.value, b.value)),
    );
}

function memeAdresse(a: AddressData, b: AddressData): boolean {
  const champs = [
    "street",
    "complement",
    "postalCode",
    "city",
    "country",
  ] as const;
  const lu = (adresse: AddressData, champ: (typeof champs)[number]) =>
    (adresse[champ] ?? "").trim().toLocaleLowerCase("fr");
  return champs.every((champ) => lu(a, champ) === lu(b, champ));
}
