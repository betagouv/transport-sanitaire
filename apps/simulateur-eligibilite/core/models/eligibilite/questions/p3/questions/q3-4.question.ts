// Q3.4 : les précisions du soin qui manquent au volet médical de la PMT et de
// la DAP, la justification d'un lieu éloigné (Q3.4.distance) et le centre de
// référence (Q3.4.a). Q3.4 n'est plus une question : la précision générique
// facultative est retirée (TXT-PARCOURS-COMPLETION-20261116). Le
// prescripteur réécrit la cellule médicale en R3 s'il veut préciser.
// Le S3141 n'a pas de volet médical. Rien de ce qu'elles recueillent ne
// requalifie P2.

import type {
  Answered,
  GivenAnswers,
  ReadByObject,
} from "../../../../../socle/index.ts";
import { Q1_3, Q1_3_A } from "../../p1/questions/q1-3.question.ts";
import { Q2_1, Q2_1_F, Q2_1_G } from "../../p2/questions/q2-1.question.ts";
import { given, question } from "../../question.ts";
import { pmtOuDap } from "../conditions/supports-du-complement.condition.ts";
import { SensDuTrajet } from "../lieux/sens-du-trajet.service.ts";

// Un retour seul ne va pas vers le centre de référence.
const unRetourSeul = SensDuTrajet.CHOISI.compute((sens) => sens === "2_RETOUR");

// La DAP au-delà de 150 km demande pourquoi le lieu de soins est éloigné.
const JUSTIFICATION_EXIGEE = given
  .cible("cible_dap_motif_longue_distance")
  .isOui();

export const Q3_4_DISTANCE = question
  .longText("Q3.4.distance", "Justification médicale du lieu de soins éloigné")
  .hint("Au-delà de 150 km, la demande d’accord préalable l’exige.")
  .mattersWhile(JUSTIFICATION_EXIGEE)
  .reminderFrom(({ answers }) => recapitulatifDuSoin(answers));

export const Q3_4_A = question
  .singleChoice(
    "Q3.4.a",
    "Le transport à prescrire comprend-il un trajet vers un centre de référence pour une maladie rare ?",
  )
  .possibleAnswers({
    "1_OUI": "Oui",
    "2_NON": "Non",
  })
  // Un retour seul ne va pas vers le centre : Non, sans question.
  .mattersWhile(pmtOuDap.and(unRetourSeul.not()))
  .reminderFrom((contexte) =>
    JUSTIFICATION_EXIGEE.in(contexte)
      ? undefined
      : recapitulatifDuSoin(contexte.answers),
  );

// ---- implémentation ----

const SEANCES = ["3_CHIMIOTHERAPIE", "4_RADIOTHERAPIE", "5_DIALYSE"] as const;

/** Une question à choix rappelée : sa réponse se rappelle sous son libellé. */
type AChoix = Answered<string> & {
  readonly labels: Readonly<Record<string, string>>;
};

/** Une ligne du rappel : un intitulé, et la réponse sous son libellé. */
type Ligne = { label: string; value: string };

/** Rien du soin ne se rappelle. */
type RienARappeler = undefined;

// Le soin, tel que P2 l'a validé, se rappelle sans se redemander, au-dessus
// de la première question que pose la page. Aucun code de nomenclature ne
// s'affiche. Le motif de Q2.1, les faits qui le précisent, et les séances que
// P1 a prouvées. Q2.1.l n'est pas codée : il n'y a pas d'intitulé à rappeler.
// L'intitulé de chaque fait rappelé est le nôtre.
function recapitulatifDuSoin(
  reponses: GivenAnswers<ReadByObject>,
): Ligne[] | RienARappeler {
  const lu = (rappelee: AChoix, intitule: string): Ligne[] => {
    const reponse = reponses.question(rappelee).value;
    return reponse
      ? [{ label: intitule, value: rappelee.labels[reponse] ?? reponse }]
      : [];
  };
  const seances = SEANCES.filter((seance) =>
    reponses.question(Q1_3).checked(seance),
  ).map((seance) => ({ label: "Séance", value: Q1_3.labels[seance] }));
  const lignes = [
    ...lu(Q2_1, "Motif"),
    ...lu(Q2_1_G, "Précision"),
    ...seances,
    ...lu(Q1_3_A, "Séance d’hémodialyse"),
    ...lu(Q2_1_F, "Séances et déplacement"),
  ];
  return lignes.length > 0 ? lignes : undefined;
}
