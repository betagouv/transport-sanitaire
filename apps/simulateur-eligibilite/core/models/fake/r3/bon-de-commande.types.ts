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
