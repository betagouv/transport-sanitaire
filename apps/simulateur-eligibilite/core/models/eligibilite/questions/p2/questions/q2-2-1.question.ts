import { Q1_3 } from "../../p1/questions/q1-3.question.ts";
import { given, question } from "../../question.ts";
import { hebergementMaternitePossible } from "../conditions/hebergement-maternite.condition.ts";
import { uneSeanceEtablie } from "../conditions/seance-etablie.condition.ts";
import { ConflitDeLieux } from "../lieux/conflit-de-lieux.service.ts";
import { Q2_1_G } from "./q2-1.question.ts";

const unSejourAProposer = given.question(Q2_1_G).answer().is("1_ENTREE").not();
const lieuxConnus = { soins: Q1_3, sousType: Q2_1_G };

function compatible(option: string) {
  return ConflitDeLieux.optionCompatible(option, lieuxConnus);
}

const situations = question
  .multipleChoice(
    "Q2.2.1",
    "L’une de ces situations s’applique-t-elle à ce déplacement ?",
  )
  .possibleAnswers({
    "1_HOSPITALISATION":
      "Hospitalisation en cours, y compris en Hospitalisation à Domicile (HAD).",
    "2_ETRANGER":
      "Au moins un lieu à l’étranger : départ, arrivée ou lieu de soins.",
    "14_EXAMEN_MATERNITE":
      "Examen obligatoire du 8ᵉ ou du 9ᵉ mois de grossesse en maternité.",
    "15_HEBERGEMENT_MATERNITE":
      "Hébergement temporaire prévu en raison de l’éloignement de la maternité.",
    "5_HTNM":
      "Hébergement temporaire non médicalisé lié aux soins, hors éloignement d’une maternité.",
    "10_RETOUR_PENITENTIAIRE": "Retour vers un établissement pénitentiaire.",
    "0_AUCUNE": "Non, aucune de ces situations",
  })
  .exclusive("0_AUCUNE")
  .offersOnlyWhatMatters()
  .possibleAnswer("1_HOSPITALISATION", (possibleAnswer) =>
    possibleAnswer
      .offeredWhen(unSejourAProposer)
      .offeredWhen(compatible("1_HOSPITALISATION")),
  )
  .possibleAnswer("5_HTNM", (possibleAnswer) =>
    possibleAnswer.offeredWhen(compatible("5_HTNM")),
  )
  .possibleAnswer("10_RETOUR_PENITENTIAIRE", (possibleAnswer) =>
    possibleAnswer.offeredWhen(compatible("10_RETOUR_PENITENTIAIRE")),
  )
  .possibleAnswer("15_HEBERGEMENT_MATERNITE", (possibleAnswer) =>
    possibleAnswer.offeredWhen(hebergementMaternitePossible),
  )
  .possibleAnswer("14_EXAMEN_MATERNITE", (possibleAnswer) =>
    possibleAnswer.revealedBy(
      uneSeanceEtablie,
      "Signaler un autre motif pour ce trajet",
    ),
  );

export const Q2_2_1 = situations.inconsistentWhen(
  ...ConflitDeLieux.incoherence("situations", {
    soins: Q1_3,
    sousType: Q2_1_G,
    situations,
  }),
);

export const Q2_2_1_B = question
  .multipleChoice(
    "Q2.2.1.b",
    "L’un de ces soins ou rendez-vous est-il concerné ?",
  )
  .possibleAnswers({
    "1_ATMP": "Accident du travail ou maladie professionnelle.",
    "6_CAMSP":
      "Soins Centre d’Action Médico-Sociale Précoce (CAMSP) ou Centre Médico-Psycho-Pédagogique (CMPP), y compris les séances en ville organisées dans le parcours de l’enfant.",
    "7_SAMSAH":
      "Soins en Service d’Accompagnement Médico-Social pour Adultes Handicapés (SAMSAH).",
    "9_PENSION_MILITAIRE": "Soins liés à une pension militaire d’invalidité.",
    "13_CONVOCATION":
      "Convocation de contrôle, expertise ou rendez-vous chez un fournisseur d’appareillage.",
    "0_AUCUN": "Non, aucun.",
  })
  .exclusive("0_AUCUN")
  .dependsOn(Q2_2_1)
  .incompatible(
    "6_CAMSP",
    "7_SAMSAH",
    "Le Centre d’Action Médico-Sociale Précoce (CAMSP) ou le Centre Médico-Psycho-Pédagogique (CMPP) accueille un enfant, le Service d’Accompagnement Médico-Social pour Adultes Handicapés (SAMSAH) un adulte : un seul des deux pour un même trajet.",
  );
