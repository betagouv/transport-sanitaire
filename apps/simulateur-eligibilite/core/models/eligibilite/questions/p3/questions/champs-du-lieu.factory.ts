// Les champs d'un lieu du trajet, après sa catégorie
// (QST-LIEUX-TROIS-CATEGORIES-20261105, DOC-LIEUX-TROIS-CATEGORIES-20261105) :
// la nature d'un autre lieu quand rien ne la prouve, son nom, le service d'une
// structure de soins. `lieu.factory.ts` les assemble.

import type { Condition, Reading } from "../../../../../socle/index.ts";
import { Q2_2_1 } from "../../p2/questions/q2-2-1.question.ts";
import { Q2_14_MOTIF } from "../../p2/questions/q2-14.question.ts";
import { given, question } from "../../question.ts";
import {
  avecUnDocument,
  uneDap,
} from "../conditions/supports-du-complement.condition.ts";
import {
  CATEGORIES,
  type Categorie,
  HTNM,
} from "../lieux/categories-du-lieu.constants.ts";
import { CategoriesDuLieu } from "../lieux/categories-du-lieu.service.ts";
import { LieuxDuTrajet } from "../lieux/lieux-du-trajet.service.ts";
import type { Extremite, Lieu } from "../lieux/lieux-du-trajet.types.ts";
import { RolesDansLeSens } from "../lieux/roles-dans-le-sens.service.ts";
import { CHAMPS_DU_LIEU } from "./champs-du-lieu.constants.ts";
import type { Categories, Etat, Rappel } from "./champs-du-lieu.types.ts";

export class ChampsDuLieuFactory {
  /**
   * La catégorie, parmi celles que P2 et l'autre lieu laissent. Une seule
   * possible se fixe sans se demander ; aucune, et l'adresse dit la
   * contradiction.
   */
  static categorie<E extends Extremite>(
    extremite: E,
    label: string,
    lieu: Reading<Lieu>,
  ) {
    return (Object.keys(CATEGORIES) as Categorie[]).reduce(
      (declaree, categorie) =>
        declaree.possibleAnswer(categorie, (possibleAnswer) =>
          possibleAnswer.offeredWhen(
            lieu.compute(({ categories }) => categories.includes(categorie)),
          ),
        ),
      question
        .singleChoice(CHAMPS_DU_LIEU[extremite].categorie, label)
        .possibleAnswers(CATEGORIES)
        .dropdown()
        .mattersWhile(
          avecUnDocument.and(
            lieu.compute(({ categories }) => categories.length > 1),
          ),
        ),
    );
  }

  /**
   * La nature d'un autre lieu qu'aucune réponse ne prouve, sur une DAP : le
   * HTNM, ou une autre à préciser.
   */
  static nature<E extends Extremite>(extremite: E, etat: Etat, rappel: Rappel) {
    return question
      .singleChoice(CHAMPS_DU_LIEU[extremite].nature, "Nature du lieu")
      .possibleAnswers({ "1_HTNM": HTNM, "2_AUTRE": "Autre nature à préciser" })
      .mattersWhile(avecUnDocument.and(uneDap).and(aPreciser(etat)))
      .reminderFrom(rappel);
  }

  /** La nature en toutes lettres, quand rien ne la prouve ni ne la choisit. */
  static precision<E extends Extremite>(
    extremite: E,
    etat: Etat,
    choix: ReturnType<typeof ChampsDuLieuFactory.nature<E>>,
    rappel: Rappel,
  ) {
    const autre = given.question(choix).answer();
    return question
      .text(CHAMPS_DU_LIEU[extremite].precision, "Nature du lieu")
      .labelFrom(({ answers }) =>
        answers.question(choix).is("2_AUTRE")
          ? "Précisez la nature du lieu"
          : "Nature du lieu",
      )
      .hintFrom(({ answers }) =>
        answers.question(Q2_14_MOTIF).checked("2_HEBERGEMENT_ENGAGEMENT") ||
        answers.question(Q2_2_1).checked("15_HEBERGEMENT_MATERNITE")
          ? "Par exemple : hôtel, maison d’accueil hospitalière ou hébergement chez un proche."
          : "Par exemple : hôtel, hébergement chez un proche ou autre lieu.",
      )
      .mattersWhile(
        avecUnDocument
          .and(aPreciser(etat))
          .and(uneDap.not().or(autre.is("2_AUTRE"))),
      )
      .reminderFrom((contexte) =>
        contexte.answers.question(choix).value === undefined
          ? rappel(contexte)
          : undefined,
      );
  }

  /**
   * Le nom d'une structure de soins ou d'un autre lieu. Il est obligatoire pour
   * une structure, et pour le HTNM d'une DAP. Il appartient à sa catégorie : en
   * changer l'efface, et y revenir ne le rend pas (02 § Q3.2/Q3.3, SQ-26).
   * Celui d'un autre lieu attend sa nature (02 § Affichage progressif du nom
   * du lieu).
   */
  static nom<E extends Extremite>(
    extremite: E,
    etat: Etat & {
      readonly htnm: Condition;
      readonly natureAcquise: Condition;
    },
    { categorie, categorieLue }: Categories,
    rappel: Rappel,
  ) {
    const structure = estUneStructure(etat);
    return question
      .text(CHAMPS_DU_LIEU[extremite].nom, "Nom du lieu")
      .labelFrom((contexte) =>
        categorieLue(contexte) === "2_STRUCTURE_DE_SOINS"
          ? "Nom de la structure"
          : "Nom du lieu",
      )
      .requiredWhen(structure.or(uneDap.and(etat.htnm)))
      .dependsOn(categorie)
      .mattersWhile(
        avecUnDocument.and(
          structure.or(estUnAutreLieu(etat).and(etat.natureAcquise)),
        ),
      )
      .reminderFrom(rappel);
  }

  /**
   * La nature d'un autre lieu, dans son panneau : son choix sur une DAP, sa
   * saisie, et ce que le nom en lit. Elle est acquise quand P2 la prouve,
   * qu'elle est choisie ou qu'elle est saisie : « Autre nature à préciser »
   * suffit, précision encore vide.
   */
  static natureDUnAutreLieu<E extends Extremite>(
    extremite: E,
    etat: Etat,
    categorie: ReturnType<typeof ChampsDuLieuFactory.categorie>,
    rappel: Rappel,
  ) {
    const nature = ChampsDuLieuFactory.nature(
      extremite,
      etat,
      rappel,
    ).shownUnder(categorie, "3_AUTRE_LIEU");
    const precision = ChampsDuLieuFactory.precision(
      extremite,
      etat,
      nature,
      rappel,
    ).shownUnder(categorie, "3_AUTRE_LIEU");
    const choisie = given.question(nature).answer();
    return {
      nature,
      precision,
      htnm: etat.nature
        .compute((n) => n === "5_HEBERGEMENT_NON_MEDICALISE")
        .or(choisie.is("1_HTNM")),
      natureAcquise: aPreciser(etat)
        .not()
        .or(choisie.isPresent())
        .or(given.question(precision).answer().isPresent()),
    };
  }

  /** Le service d'une structure de soins, facultatif. */
  static service<E extends Extremite>(extremite: E, etat: Etat) {
    return question
      .text(CHAMPS_DU_LIEU[extremite].service, "Service concerné")
      .optional()
      .mattersWhile(avecUnDocument.and(estUneStructure(etat)));
  }

  /** L'adresse. Celle du départ dit les lieux que P2 contredit. */
  static adresse<E extends Extremite>(
    extremite: E,
    label: string,
    rappel: Rappel,
  ) {
    const adresse = question
      .address(CHAMPS_DU_LIEU[extremite].adresse, label)
      .mattersWhile(avecUnDocument)
      .abroadIf(({ answers }) => LieuxDuTrajet.aLEtranger(extremite, answers))
      .reminderFrom(rappel);
    return extremite === "depart"
      ? adresse
          .inconsistentWhen(
            ROLES_CONTRADICTOIRES,
            "Les réponses précédentes donnent au départ ou à l’arrivée deux lieux différents. Revenez par « Précédent » pour les corriger.",
          )
          .inconsistentWhen(
            CONTRAIRES_A_Q26,
            "Les lieux contredisent le type de structure établi en Q2.6 : corriger le trajet.",
          )
      : adresse;
  }
}

// ---- implémentation ----

// Un autre lieu dont la nature n'est pas prouvée : elle se choisit ou se
// saisit.
function aPreciser({ categorie, nature }: Etat): Condition {
  return categorie.computeWith(
    nature,
    (lue, prouvee) =>
      lue === "3_AUTRE_LIEU" &&
      CategoriesDuLieu.natureEnLettres(prouvee) === undefined,
  );
}

function estUneStructure({ categorie }: Etat): Condition {
  return categorie.compute((lue) => lue === "2_STRUCTURE_DE_SOINS");
}

function estUnAutreLieu({ categorie }: Etat): Condition {
  return categorie.compute((lue) => lue === "3_AUTRE_LIEU");
}

// Deux situations de P2 se contredisent sur un lieu (TS1014-AUDIT-02).
const ROLES_CONTRADICTOIRES = RolesDansLeSens.ENTREES_DES_LIEUX.compute(
  RolesDansLeSens.desRolesContradictoires,
);

// L'USLD ou l'EHPAD de Q2.6 n'a sa place à aucun des deux lieux.
const CONTRAIRES_A_Q26 = RolesDansLeSens.ENTREES_DES_LIEUX.compute(
  LieuxDuTrajet.lieuxContrairesAQ26,
);
