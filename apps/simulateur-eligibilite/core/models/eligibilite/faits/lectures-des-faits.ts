import { ReadingFactory, uneRegle } from "../../../socle/index.ts";
import type { Questions } from "../questions/reponses.types.ts";
import type { Faits } from "./noms.constants.ts";

export const given = new ReadingFactory<Questions, Faits>();

export const UN_SEJOUR_EN_ETABLISSEMENT = given
  .question("Q2.2.1")
  .answer()
  .checked("1_HOSPITALISATION")
  .and(
    given
      .question("Q2.2.1.cadre")
      .answer()
      .is("1_ETABLISSEMENT")
      .or(given.question("Q2.1.g").answer().is("2_SORTIE")),
  );

export const UN_SEJOUR_EN_HAD = given
  .question("Q2.2.1")
  .answer()
  .checked("1_HOSPITALISATION")
  .and(given.question("Q2.2.1.cadre").answer().is("2_HAD"));

export const UNE_ENTREE_SIMPLE = given
  .question("Q2.13.depart")
  .answer()
  .isOneOf(
    "1_DOMICILE",
    "5_HEBERGEMENT_NON_MEDICALISE",
    "6_ETABLISSEMENT_PENITENTIAIRE",
  );

const SANS_SEANCE = given
  .question("Q1.3")
  .answer()
  .isPresent()
  .and(given.question("Q1.3").answer().checked("3_CHIMIOTHERAPIE").not())
  .and(given.question("Q1.3").answer().checked("4_RADIOTHERAPIE").not())
  .and(given.question("Q1.3.a").answer().is("1_OUI").not());

export const SANS_SEANCE_NI_SEJOUR = given
  .question("Q2.1")
  .answer()
  .isPresent()
  .and(SANS_SEANCE)
  .and(
    given
      .question("Q2.1")
      .answer()
      .is("8_HOSPITALISATION")
      .not()
      .or(given.question("Q2.1.g").answer().is("3_ADMISSION_HAD")),
  );

export const UNE_SORTIE_VERS_LA_PRISON = uneRegle().nonSi(
  given
    .question("Q2.2.1")
    .answer()
    .checked("10_RETOUR_PENITENTIAIRE")
    .and(given.question("Q2.1.g").answer().is("2_SORTIE"))
    .and(given.question("Q2.2.1.a").answer().is("1_OUI").not()),
  "Sortie définitive vers la prison.",
);

export const UNE_PERMISSION_ECARTE_LE_TRANSFERT = uneRegle().nonSi(
  given
    .question("Q2.5")
    .answer()
    .isValidated()
    .not()
    .and(given.question("Q2.2.1.a").answer().is("1_OUI")),
  "Une permission n'est ni un transfert ni un déplacement pour soins.",
);

export const UN_SEJOUR_ECARTE = uneRegle().nonSiEcartee(
  given.question("Q2.2.1").answer(),
  "1_HOSPITALISATION",
  "« déjà hospitalisé » proposé, non coché.",
);

export const URGENCE_EN_ATTENTE =
  "Q2.3.4 n'a pas de réponse : elle attend, ou ses gardes l'écartent.";
