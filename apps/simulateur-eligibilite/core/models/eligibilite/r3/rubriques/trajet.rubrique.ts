import type { Reading } from "../../../../socle/index.ts";
import {
  type Categorie,
  HTNM,
} from "../../questions/p3/lieux/categories-du-lieu.constants.ts";
import { CategoriesDuLieu } from "../../questions/p3/lieux/categories-du-lieu.service.ts";
import { LieuxDuTrajet } from "../../questions/p3/lieux/lieux-du-trajet.service.ts";
import type { Extremite } from "../../questions/p3/lieux/lieux-du-trajet.types.ts";
import { SensDuTrajet } from "../../questions/p3/lieux/sens-du-trajet.service.ts";
import { Q3_3 } from "../../questions/p3/questions/q3-3.question.ts";
import { given } from "../../questions/reponses.ts";
import { LieuxDuCerfa } from "./lieux-du-cerfa.service.ts";
import type { Rubrique } from "./rubrique.types.ts";

export type Trajet = {
  readonly depart_domicile: boolean;
  readonly depart_structure?: string;
  readonly depart_autre?: string;
  readonly arrivee_domicile: boolean;
  readonly arrivee_structure?: string;
  readonly arrivee_autre?: string;
  readonly aller_retour: boolean;
};

export const TRAJET: Rubrique<Trajet> = {
  depart_domicile: LieuxDuCerfa.auDomicile("depart"),
  depart_structure: zone("depart", "2_STRUCTURE_DE_SOINS"),
  depart_autre: zone("depart", "3_AUTRE_LIEU"),
  arrivee_domicile: LieuxDuCerfa.auDomicile("arrivee"),
  arrivee_structure: zone("arrivee", "2_STRUCTURE_DE_SOINS"),
  arrivee_autre: zone("arrivee", "3_AUTRE_LIEU"),
  aller_retour: SensDuTrajet.CHOISI.compute(
    (sens) => sens === "3_ALLER_RETOUR_EQUIVALENT",
  ),
};

type ZoneVide = undefined;

type Lieu = ReturnType<typeof lieu> extends Reading<infer Lu> ? Lu : never;

const USLD = "Unité de Soins de Longue Durée (USLD)";

function lieu(extremite: Extremite) {
  const questions = LieuxDuCerfa.QUESTIONS[extremite];
  return given.all({
    categorie: questions.categorieDuLieu,
    nature: LieuxDuTrajet.natureDuLieuChoisi(extremite, Q3_3.choix),
    htnm: questions.htnm,
    nom: given.question(questions.nom).answer(),
    service: given.question(questions.service).answer(),
    precision: given.question(questions.precision).answer(),
    adresse: given.question(questions.adresse).answer(),
  });
}

function zone(extremite: Extremite, cible: Categorie) {
  return lieu(extremite).compute((lu): string | ZoneVide =>
    lu.categorie === cible ? lieuEnUnTexte(lu) : undefined,
  );
}

function lieuEnUnTexte(lu: Lieu): string | ZoneVide {
  const designation =
    lu.categorie === "2_STRUCTURE_DE_SOINS" ? structure(lu) : autreLieu(lu);
  const parties = [
    ...designation,
    ...LieuxDuCerfa.adresseEnParties(lu.adresse.value),
  ]
    .map((partie) => partie?.trim())
    .filter((partie): partie is string => Boolean(partie))
    .filter((partie, rang, toutes) => toutes.indexOf(partie) === rang);
  return parties.length > 0 ? parties.join(", ") : undefined;
}

function structure({ nature, nom, service }: Lieu) {
  const usld = nature === "4_USLD";
  const leService =
    service.value && !(usld && service.value.trim() === USLD)
      ? `Service : ${service.value}`
      : undefined;
  return [usld ? USLD : undefined, nom.value, leService];
}

function autreLieu({ htnm, nature, nom, precision }: Lieu) {
  const enLettres = htnm
    ? HTNM
    : precision.value?.trim() || CategoriesDuLieu.natureEnLettres(nature);
  return [enLettres, nom.value];
}
