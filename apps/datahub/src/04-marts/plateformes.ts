export function joindrePlateformes(noms: Set<string>): string {
  return [...noms].sort().join(SEPARATEUR);
}

export function separerPlateformes(valeur: string): string[] {
  return valeur.split(SEPARATEUR).filter(Boolean);
}

const SEPARATEUR = " + ";
