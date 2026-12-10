export const NATURES_DU_LIEU = {
  "1_DOMICILE": "Domicile",
  "2_ETABLISSEMENT_DE_SANTE": "Établissement de santé ou centre de soins",
  "3_EHPAD":
    "Établissement d'Hébergement pour Personnes Âgées Dépendantes (EHPAD)",
  "4_USLD": "Unité de Soins de Longue Durée (USLD)",
  "5_HEBERGEMENT_NON_MEDICALISE":
    "Hébergement Temporaire Non Médicalisé (HTNM)",
  "6_ETABLISSEMENT_PENITENTIAIRE": "Établissement pénitentiaire",
  "7_CABINET": "Cabinet d’un professionnel de santé",
  "8_AUTRE_LIEU": "Autre lieu",
} as const;

export type Nature = keyof typeof NATURES_DU_LIEU;
