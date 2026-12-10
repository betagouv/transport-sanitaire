import { Q1_3 } from "../../p1/questions/q1-3.question.ts";
import { given, question } from "../../question.ts";
import { ConflitDeLieux } from "../lieux/conflit-de-lieux.service.ts";

const unMotifDeP1 = given
  .fait("fait_situation_soins_qualifiante")
  .isOui()
  .or(given.cible("cible_mode_ambulance").isOui())
  .or(given.cible("cible_ald_qualifiante").isOui())
  .or(given.cible("cible_mineur_soins_prolonges").isOui());

const cas = given.question(Q1_3).answer();
const SEANCES = ["3_CHIMIOTHERAPIE", "4_RADIOTHERAPIE", "5_DIALYSE"] as const;
const plusieursSeances = cas.compute(
  (cochees) => SEANCES.filter((seance) => cochees.checked(seance)).length >= 2,
);

export const Q2_1 = question
  .singleChoice(
    "Q2.1",
    "Quelle situation médicale ou quel événement motive ce déplacement ?",
  )
  .possibleAnswers({
    "1_CONSULTATION":
      "Consultation médicale de diagnostic, de traitement ou de suivi.",
    "2_DENTISTE_OU_SAGE_FEMME":
      "Consultation ou soin réalisé par un chirurgien-dentiste ou une sage-femme.",
    "3_IMAGERIE":
      "Examen d’imagerie (radiographie, scanner, IRM), exploration (électrocardiogramme, endoscopie) ou geste médical ciblé (biopsie, infiltration).",
    "4_BIOLOGIE": "Analyse ou examen de biologie médicale.",
    "5_PARAMEDICAL":
      "Rééducation, orthophonie, soins infirmiers ou autre soin paramédical.",
    "7_PSYCHOLOGUE":
      "Séance avec un psychologue, y compris dans le cadre de Mon soutien psy.",
    "8_HOSPITALISATION":
      "Entrée ou sortie d’hospitalisation, ou admission en Hospitalisation à Domicile (HAD).",
    "9_TRANSFERT":
      "Transfert entre établissements, ou déplacement pour soin pendant l’hospitalisation.",
    "14_AUTRE": "Autre motif de déplacement.",
  })
  .mattersWhile(unMotifDeP1.not());

export const Q2_1_F = question
  .singleChoice(
    "Q2.1.f",
    "Les séances sélectionnées motivent-elles le même déplacement vers le même lieu de soins ?",
  )
  .possibleAnswers({
    "1_OUI": "Oui, il s’agit du même déplacement et du même lieu",
    "2_NON": "Non, il s’agit de déplacements ou de lieux différents",
  })
  .appliesWhen(plusieursSeances)
  .dependsOn({ question: Q1_3, possibleAnswers: SEANCES })
  .possibleAnswer("2_NON", (possibleAnswer) =>
    possibleAnswer.blocks(
      "Une simulation porte sur un seul déplacement. Corrigez les séances en Q1.3, puis faites une simulation par déplacement.",
    ),
  );

const sousType = question
  .singleChoice("Q2.1.g", "Plus précisément ?")
  .possibleAnswers({
    "1_ENTREE": "Entrée dans un établissement de santé",
    "2_SORTIE": "Sortie d’un établissement de santé",
    "3_ADMISSION_HAD": "Admission en hospitalisation à domicile (HAD)",
  })
  .appliesWhen(given.question(Q2_1).answer().is("8_HOSPITALISATION"))
  .dependsOn(Q2_1)
  .shownUnder(Q2_1, "8_HOSPITALISATION");

export const Q2_1_G = sousType.inconsistentWhen(
  ...ConflitDeLieux.incoherence("sousType", {
    soins: Q1_3,
    sousType,
  }),
);
