import type { AnswerOf } from "../../../../../socle/index.ts";
import { given, question } from "../../question.ts";
import { Evenements } from "./evenements.service.ts";
import { Q1_2 } from "./q1-2.question.ts";

const CRITERES_D_AMBULANCE = [
  "7_ALLONGE",
  "8_BRANCARDAGE",
  "9_SURVEILLANCE",
  "10_OXYGENE",
  "11_ASEPSIE",
] as const satisfies readonly AnswerOf<typeof Q1_2>[number][];

const unCritereDAmbulance = given
  .question(Q1_2)
  .answer()
  .compute((criteres) =>
    CRITERES_D_AMBULANCE.some((critere) => criteres.checked(critere)),
  );

const unModePartageable = given
  .cible("cible_mode_tap_ou_tpmr")
  .assuming("fait_p1_complete")
  .isOui();

const ORDRE_DES_CAS = [
  "1_FORTE_CORPULENCE",
  "2_ALD",
  "8_MINEUR_SOINS_CONTINUS",
  "3_CHIMIOTHERAPIE",
  "4_RADIOTHERAPIE",
  "5_DIALYSE",
  "9_ACCIDENT_TIERS",
  "6_PARTAGE_INCOMPATIBLE",
] as const;

export const Q1_3 = question
  .multipleChoice(
    "Q1.3",
    "Avant d’établir le mode de transport adéquat, sélectionnez les éventuels cas particuliers concernant le patient.",
  )
  .possibleAnswers({
    "1_FORTE_CORPULENCE":
      "Le patient pèse au moins 110 kg et présente un IMC ≥ 30.",
    "2_ALD":
      "Le patient est en Affection Longue Durée (ALD) exonérante reconnue.",
    "3_CHIMIOTHERAPIE": "Ce déplacement concerne une séance de chimiothérapie.",
    "4_RADIOTHERAPIE": "Ce déplacement concerne une séance de radiothérapie.",
    "5_DIALYSE": "Ce déplacement concerne une séance de dialyse en centre.",
    "6_PARTAGE_INCOMPATIBLE":
      "L’état de santé du patient n’est pas compatible avec un transport partagé.",
    "7_AUCUNE": "Aucune de ces situations.",
    "8_MINEUR_SOINS_CONTINUS":
      "Le patient a moins de 18 ans et ce déplacement est lié à des soins continus dont la durée totale prévue dépasse six mois.",
    "9_ACCIDENT_TIERS":
      "Ce déplacement est en rapport avec un accident causé par un tiers.",
  })
  .order(...ORDRE_DES_CAS)
  .exclusive("7_AUCUNE")
  .possibleAnswer("1_FORTE_CORPULENCE", (possibleAnswer) =>
    possibleAnswer.offeredWhen(unCritereDAmbulance),
  )
  .possibleAnswer("6_PARTAGE_INCOMPATIBLE", (possibleAnswer) =>
    possibleAnswer.offeredWhen(unModePartageable),
  );

export const Q1_3_BARIATRIQUE = question
  .singleChoice(
    "Q1.3.bariatrique",
    "Précisez la situation clinique du patient :",
  )
  .possibleAnswers({
    "1_NIVEAU_1": "Poids d’au moins 110 kg et strictement inférieur à 240 kg.",
    "2_NIVEAU_2": "Poids supérieur ou égal à 240 kg.",
  })
  .optional()
  .withoutOptionalMention()
  .clearable()
  .appliesWhen(given.question(Q1_3).answer().checked("1_FORTE_CORPULENCE"))
  .shownUnder(Q1_3, "1_FORTE_CORPULENCE")
  .dependsOn({ question: Q1_3, possibleAnswers: ["1_FORTE_CORPULENCE"] })
  .dependsOn({ question: Q1_2, possibleAnswers: CRITERES_D_AMBULANCE })
  .dropsItsAnchorWhenUnanswered()
  .trackedAsItsAnchor();

export const Q1_3_B = question
  .singleChoice(
    "Q1.3.b",
    "Précisez le lien entre le transport et l'Affection Longue Durée (ALD) de votre patient",
  )
  .possibleAnswers({
    "1_LIEN_DIRECT":
      "Soin ou examen directement lié au traitement de cette ALD (soin ou examen inscrit au protocole de soins de cette ALD)",
    "2_SANS_LIEN_DIRECT":
      "Soin ou examen sans lien direct avec cette ALD (traumatisme distinct, intercurrence, autre affection)",
  })
  .appliesWhen(given.question(Q1_3).answer().checked("2_ALD"))
  .shownUnder(Q1_3, "2_ALD");

export const Q1_3_ACCIDENT_TIERS_DATE = question
  .date(
    "Q1.3.accident_tiers_date",
    "À quelle date cet accident a-t-il eu lieu ?",
  )
  .boundsFrom(Evenements.jusquAujourdhui)
  .appliesWhen(given.question(Q1_3).answer().checked("9_ACCIDENT_TIERS"))
  .shownUnder(Q1_3, "9_ACCIDENT_TIERS");

export const Q1_3_A = question
  .singleChoice(
    "Q1.3.a",
    "La séance prévue est-elle une séance d’hémodialyse ?",
  )
  .possibleAnswers({
    "1_OUI": "Oui.",
    "2_AUTRE_DIALYSE": "Non, il s’agit d’une autre dialyse en centre.",
  })
  .appliesWhen(given.question(Q1_3).answer().checked("5_DIALYSE"))
  .shownUnder(Q1_3, "5_DIALYSE");
