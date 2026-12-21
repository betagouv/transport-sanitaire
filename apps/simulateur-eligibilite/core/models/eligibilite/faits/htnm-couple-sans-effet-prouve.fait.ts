import { unFaitSansEffet } from "../../../socle/index.ts";

export const htnmCoupleSansEffetProuve = unFaitSansEffet(
  "fait_htnm_couple_sans_effet_prouve",
  {
    fait: "fait_htnm_couple_lieux",
    cibles: [
      "cible_issue_id",
      "cible_reason_code",
      "cible_financeur",
      "cible_support_id",
      "cible_attente_accord",
      "cible_question_urgence_a_afficher",
    ],
  },
);
