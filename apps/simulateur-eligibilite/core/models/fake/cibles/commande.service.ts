export class Commande {
  static readonly AUCUNE = "aucune";

  static de(boisson: string | null, avec: readonly string[]): string {
    if (boisson === null) return Commande.AUCUNE;
    return avec.length > 0 ? `${boisson}, ${avec.join(" et ")}` : boisson;
  }
}
