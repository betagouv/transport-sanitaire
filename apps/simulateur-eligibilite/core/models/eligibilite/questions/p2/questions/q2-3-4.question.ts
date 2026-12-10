import { given, question } from "../../question.ts";
import { Q2_3_1 } from "./q2-3-1.question.ts";
import { Q2_3_2 } from "./q2-3-2.question.ts";
import { Q2_14_ELOIGNEMENT, Q2_14_MOTIF } from "./q2-14.question.ts";

const serie = motif("cible_dap_motif_serie");
const maternite = motif("cible_dap_motif_engagement_maternite");

export const Q2_3_4 = question
  .singleChoice("Q2.3.4", "Ce transport est-il urgent ?")
  .possibleAnswers({
    "1_OUI": "Oui.",
    "2_NON": "Non.",
  })
  .mattersWhile(given.cible("cible_question_urgence_a_afficher").isOui())
  .shownUnder(Q2_3_1, "2_PLUS_DE_CINQUANTE_KM", serie)
  .shownUnder(Q2_3_1, "3_PLUS_DE_CENT_CINQUANTE_KM", {
    while: given
      .cible("cible_dap_motif_longue_distance")
      .isOui()
      .or(serie.while),
  })
  .shownUnder(Q2_3_2, motif("cible_dap_motif_avion_bateau"))
  .shownUnder(Q2_14_ELOIGNEMENT, "1_PLUS_DE_QUARANTE_CINQ_MINUTES", maternite)
  .shownUnder(Q2_14_ELOIGNEMENT, "2_COMMUNE_DESIGNEE_PAR_L_ARS", maternite)
  .shownUnder(Q2_14_MOTIF, "2_HEBERGEMENT_ENGAGEMENT", maternite);

function motif(cible: Parameters<typeof given.cible>[0]) {
  return { while: given.cible(cible).isOui() };
}
