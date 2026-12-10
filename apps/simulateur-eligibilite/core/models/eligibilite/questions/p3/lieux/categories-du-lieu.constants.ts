export const CATEGORIES = {
  "1_DOMICILE": "Domicile",
  "2_STRUCTURE_DE_SOINS": "Structure de soins",
  "3_AUTRE_LIEU": "Autre lieu",
} as const;

export type Categorie = keyof typeof CATEGORIES;

export const HTNM = "Hébergement Temporaire Non Médicalisé (HTNM)";
