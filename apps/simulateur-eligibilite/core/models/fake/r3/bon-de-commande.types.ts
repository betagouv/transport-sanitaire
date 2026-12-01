// Le DTO du bon de commande : ce que l'écran doit placer dans son gabarit. Il
// parle en mots clairs (`avec_lait`).

export type BonDeCommande = {
  fields: {
    commande: string;
    nombre_de_tasses: string;
    date: string;
    adresse_de_facturation?: string;
    avec_lait: boolean;
    avec_sucre: boolean;
    avec_citron: boolean;
    instructions?: string;
  };
  drawings: { au_nom_de?: string };
};
