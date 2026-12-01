// La commande en une phrase : la boisson et ce qui l'accompagne.

export class Commande {
  /** La commande d'un questionnaire où rien n'est demandé. */
  static readonly AUCUNE = "aucune";

  /** « thé, lait et sucre », ou `AUCUNE` sans boisson. */
  static de(boisson: string | null, avec: readonly string[]): string {
    if (boisson === null) return Commande.AUCUNE;
    return avec.length > 0 ? `${boisson}, ${avec.join(" et ")}` : boisson;
  }
}
