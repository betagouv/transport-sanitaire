import type { AnswerOf, Condition } from "../../../../../socle/index.ts";
import { Q1_3 } from "../../p1/questions/q1-3.question.ts";
import { given, question } from "../../question.ts";
import {
  unSejourEnEtablissement,
  unSejourEnHad,
} from "../conditions/sejour.condition.ts";
import { ConflitDeLieux } from "../lieux/conflit-de-lieux.service.ts";
import { Q2_1_G } from "./q2-1.question.ts";
import { Q2_2_1 } from "./q2-2-1.question.ts";
import { Q2_2_1_A } from "./q2-2-1-a.question.ts";
import { Q2_2_1_CADRE } from "./q2-2-1-cadre.question.ts";
import { Q2_3_2 } from "./q2-3-2.question.ts";
import { Q2_5 } from "./q2-5.question.ts";
import { Q2_7 } from "./q2-7.question.ts";
import { uneAdmissionEnHadEtablie } from "./q2-13-admission-had.question.ts";

const deplacement = given.question(Q2_5).answer();
const unTransfert = deplacement.is("1_TRANSFERT");
const unAutreDeplacement = deplacement.is("2_AUTRE_DEPLACEMENT");

const unAdulteAutorise = given.question(Q2_7).answer().is("3_ADULTE_AUTORISEE");

const sansLigneReguliere = given
  .question(Q2_3_2)
  .answer()
  .compute((ligne) => ligne.isNot(true));

const unTypeAPoser = unTransfert;

export const Q2_6_A = question
  .singleChoice("Q2.6.a", "Le transfert est-il définitif ou provisoire ?")
  .possibleAnswers({
    "1_DEFINITIF": "Définitif (au moins 48 heures).",
    "2_PROVISOIRE":
      "Provisoire (moins de 48 heures avec retour dans l’établissement d’origine).",
  })
  .appliesWhen(unTypeAPoser);

const type = given.question(Q2_6_A).answer();

const desExceptionsAPoser = unTransfert
  .or(unAutreDeplacement.and(unSejourEnEtablissement))
  .or(unAdulteAutorise.and(sansLigneReguliere))
  .or(given.question(Q2_1_G).answer().is("3_ADMISSION_HAD"))
  .or(unSejourEnHad)
  .and(unTypeAPoser.not().or(type.isPresent()))
  .and(uneAdmissionEnHadEtablie.not());

const exceptions = question
  .multipleChoice(
    "Q2.6",
    "Quelle situation précise et quelles exceptions s’appliquent à ce déplacement ?",
  )
  .possibleAnswers({
    "2_ADMISSION_SANS_SEJOUR":
      "Admission dans un nouvel établissement, sans hospitalisation dans l’établissement de départ.",
    "3_CENTRE_QUINZE":
      "Transport sanitaire demandé par le Centre 15, hors Structure Mobile d’Urgence et de Réanimation (SMUR), dans le cadre de l’aide médicale urgente.",
    "4_AIR_MER": "Trajet aérien ou maritime autre qu’en ligne régulière.",
    "5_HAD":
      "Transport prescrit par une Hospitalisation à Domicile (HAD) hors soins liés à la Hospitalisation à Domicile (HAD).",
    "6_USLD":
      "Transport depuis/vers Unité de Soins de Longue Durée (USLD) hors même implantation géographique.",
    "7_EHPAD":
      "Transport depuis/vers Établissement d'Hébergement pour Personnes Âgées Dépendantes (EHPAD) hors même implantation géographique.",
    "8_RADIOTHERAPIE":
      "Transfert <48 heures pour radiothérapie en exercice libéral ou centre de santé.",
    "9_DIALYSE_A_DOMICILE": "Patient pratiquant la dialyse à domicile.",
    "10_ADMISSION_HAD":
      "Patient hospitalisé rentrant à domicile pour une admission en Hospitalisation à Domicile (HAD).",
    "11_AUCUNE": "Aucune de ces exceptions.",
  })
  .appliesWhen(desExceptionsAPoser)
  .exclusive("11_AUCUNE");

type Exception = AnswerOf<typeof exceptions>[number];

const EXCEPTIONS_A_PROPOSER: Partial<Record<Exception, Condition>> = {
  "2_ADMISSION_SANS_SEJOUR": unTransfert
    .and(type.is("1_DEFINITIF"))
    .and(unSejourEnEtablissement.not()),
  "3_CENTRE_QUINZE": unTransfert,
  "4_AIR_MER": sansLigneReguliere,
  "8_RADIOTHERAPIE": unTransfert
    .and(type.is("2_PROVISOIRE"))
    .or(unAutreDeplacement)
    .or(unAdulteAutorise),
};

const conflitDeLieux = ConflitDeLieux.incoherence("contexte", {
  soins: Q1_3,
  sousType: Q2_1_G,
  situations: Q2_2_1,
  sejour: Q2_2_1_CADRE,
  enPermission: Q2_2_1_A,
  transfert: Q2_5,
  contexte: exceptions,
});

export const Q2_6 = (
  Object.entries(EXCEPTIONS_A_PROPOSER) as [Exception, Condition][]
)
  .reduce(
    (declaree, [exception, aProposer]) =>
      declaree.possibleAnswer(exception, (possibleAnswer) =>
        possibleAnswer.offeredWhen(aProposer),
      ),
    exceptions,
  )
  .inconsistentWhen(...conflitDeLieux);
