export class SansBlancsDeTrop {
  static texte(texte: string): string {
    return texte.replace(/\s+/g, " ").trim();
  }
}
