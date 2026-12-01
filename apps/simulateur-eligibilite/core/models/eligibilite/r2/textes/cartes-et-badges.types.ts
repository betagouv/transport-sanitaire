// La forme d'une carte de mode de la fiche patient positive, que
// `CartesEtBadges` choisit et que l'écran affiche.

/** Une carte de la fiche, et si c'est celle de la situation du patient. */
export type CarteAffichee = {
  readonly titre: string;
  readonly texte: string;
  readonly retenue: boolean;
};
