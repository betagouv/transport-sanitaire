import { MENTIONS_BARIATRIQUES } from "../../../../../core/models/eligibilite/r3/rubriques/mentions-bariatriques.constants";
import type { StrictOptions } from "../../../../socle";

export const LIBELLE_DU_TEXTE_MEDICAL =
  "Éléments d’ordre médical et commentaires";

export const TEXTE_MEDICAL_RELU: StrictOptions = {
  review: {
    label: "Éléments d’ordre médical",
    overflowing:
      "Ce texte est trop long pour tenir sur le volet médical de la prescription. Raccourcissez-le pour continuer.",
    fitting:
      "Ce texte figurera sur le volet médical de la prescription. Vous pouvez le modifier si nécessaire.",
    empty:
      "Vous pouvez ajouter une précision qui figurera sur le volet médical de la prescription, ou laisser ce champ vide.",
    watched: {
      mentions: [
        MENTIONS_BARIATRIQUES.niveau_1,
        MENTIONS_BARIATRIQUES.niveau_2,
      ],
      message:
        "Le niveau de transport bariatrique a changé. Vérifiez la mention dans votre texte.",
    },
  },
};
