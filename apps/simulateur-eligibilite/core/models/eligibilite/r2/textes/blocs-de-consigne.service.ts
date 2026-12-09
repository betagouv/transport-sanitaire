import type { BlocDeConsigne, Puce } from "./blocs-de-consigne.types.ts";

export class BlocsDeConsigne {
  static duTexte(texte: string): BlocDeConsigne[] {
    const lignes = texte.split("<br>").filter((ligne) => ligne.trim() !== "");
    return BlocsDeConsigne.desLignes(lignes, []);
  }

  static desLignes(
    lignes: readonly string[],
    badges: readonly string[],
  ): BlocDeConsigne[] {
    const blocs: BlocDeConsigne[] = [];
    for (const ligne of lignes) {
      const dernier = blocs.at(-1);
      if (!PUCE.test(ligne)) {
        blocs.push({ type: "paragraphe", texte: ligne.trim() });
        continue;
      }
      const puce = puceDe(ligne.replace(PUCE, "").trim(), badges);
      if (!puce) continue;
      if (dernier?.type === "liste") {
        blocs[blocs.length - 1] = {
          ...dernier,
          puces: [...dernier.puces, puce],
        };
      } else blocs.push({ type: "liste", puces: [puce] });
    }
    return blocs;
  }
}

const BADGES = "[badges]";
const PUCE = /^\s*•\s*/;

function puceDe(texte: string, badges: readonly string[]): Puce | null {
  if (!texte.includes(BADGES)) return { texte };
  if (badges.length === 0) return null;
  return { texte: texte.split(BADGES)[0]?.trim() ?? "", badges };
}
