export function normaliserFiness(valeur: string): string {
  if (!TRONQUE.test(valeur)) return valeur;
  return valeur.padStart(LONGUEUR, "0");
}

const LONGUEUR = 9;
const TRONQUE = /^(?!0+$)\d{1,8}$/;
