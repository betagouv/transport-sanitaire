// Les identifiants des champs d'un lieu du trajet, départ (Q3.2) ou arrivée
// (Q3.3).

/** Les identifiants des champs de chaque lieu. */
export const CHAMPS_DU_LIEU = {
  depart: {
    categorie: "Q3.2.categorie",
    nature: "Q3.2.nature",
    precision: "Q3.2.precision",
    nom: "Q3.2.nom",
    service: "Q3.2.service",
    adresse: "Q3.2.adresse",
  },
  arrivee: {
    categorie: "Q3.3.categorie",
    nature: "Q3.3.nature",
    precision: "Q3.3.precision",
    nom: "Q3.3.nom",
    service: "Q3.3.service",
    adresse: "Q3.3.adresse",
  },
} as const;
