// Le contexte d'une fiche patient positive : la phrase qui dit pourquoi
// le transport est pris en charge, son motif (`motif.types.ts`), et le motif
// administratif que le modus reprend. Des fonctions pures de la trace, sans
// React.
//
// Un code de contexte n'est posé que si la cible qui le justifie est prouvée,
// jamais par défaut. L'ambulance (B) est un mode terrestre : quand
// Q2.3.2.terrestre réduit le trajet à la ligne régulière, elle n'a rien à
// justifier et ne se pose pas (R03). Le contexte retenu est celui dont les
// `codes` sont exactement les codes établis. Les mots viennent du catalogue.
// Chaque texte déclare ce qu'il lit des cibles (`ce-que-lit-un-bloc.types.ts`).

import type { Cibles } from "../../cibles/noms.constants.ts";
import { given } from "../../questions/reponses.ts";
import type {
  AucunTexte,
  IssuePositive,
  TexteCode,
} from "./catalogue.types.ts";
import { CeQueLitUnBlocFactory } from "./ce-que-lit-un-bloc.factory.ts";
import type { TraceDe } from "./ce-que-lit-un-bloc.types.ts";
import { LexiqueDuTexte } from "./lexique-du-texte.service.ts";

// Chaque code, et la cible qui le prouve. Le M ne se pose que pour un mineur
// reconnu dont l'ALD n'est pas à 100 % : la cible l'établit déjà.
const CODES = [
  ["H", "cible_hospitalisation_ou_seances_assimilees"],
  ["T", "cible_situation_at_mp"],
  ["A", "cible_ald_juridiquement_qualifiante_3_ou_4_degres"],
  ["M", "cible_mineur_ald_non_exonerante_reconnue"],
  ["B", "cible_mode_ambulance"],
] as const satisfies readonly (readonly [string, keyof Cibles])[];

export class ContexteDuResultat {
  /** Ce que lisent les codes de contexte : la cible de chaque code. */
  static readonly LU_PAR_LES_CODES = CeQueLitUnBlocFactory.lecture({
    cibles: given.cibles(...CODES.map(([, cible]) => cible)),
  });

  /** Ce que lisent la phrase du contexte et le motif administratif. */
  static readonly LU = CeQueLitUnBlocFactory.lecture(
    {},
    ContexteDuResultat.LU_PAR_LES_CODES,
    LexiqueDuTexte.LU,
  );

  /** Les codes de contexte que cette trace établit, dans l'ordre H, T, A, M, B. */
  static codes(
    trace: TraceDe<typeof ContexteDuResultat.LU_PAR_LES_CODES>,
  ): readonly string[] {
    return CODES.filter((code) => etabli(code, trace)).map(([code]) => code);
  }

  /** Le contexte que la phrase affiche ; absent si aucun ne convient. */
  static motif(
    issue: IssuePositive,
    trace: TraceDe<typeof ContexteDuResultat.LU_PAR_LES_CODES>,
  ): TexteCode | AucunTexte {
    return motifDesCodes(issue.contexts, trace);
  }

  /** La phrase du contexte, lexique rempli ; absente si aucun contexte ne convient. */
  static phrase(
    issue: IssuePositive,
    trace: TraceDe<typeof ContexteDuResultat.LU>,
  ): string | AucunTexte {
    const texte = ContexteDuResultat.motif(issue, trace)?.text;
    return texte && LexiqueDuTexte.texte(issue, trace, texte);
  }

  /**
   * Le motif administratif du modus, lexique rempli ; absent si aucun ne
   * convient. Ses définitions sont celles de `administrativeLexicon` quand
   * l'issue en porte (TS1014-J02).
   */
  static motifAdministratif(
    issue: IssuePositive,
    trace: TraceDe<typeof ContexteDuResultat.LU>,
  ): string | AucunTexte {
    const texte = motifDesCodes(issue.administrativeBases, trace)?.text;
    const { administrativeLexicon } = issue;
    const lexique = administrativeLexicon && {
      ...issue,
      lexicon: { ...issue.lexicon, ...administrativeLexicon },
    };
    return texte && LexiqueDuTexte.texte(lexique ?? issue, trace, texte);
  }

  /** Le texte dont les codes sont exactement ceux-ci, sans lexique. */
  static motifExact(
    textes: readonly TexteCode[],
    etablis: readonly string[],
  ): TexteCode | AucunTexte {
    return textes.find(({ codes }) => memesCodes(codes, etablis));
  }
}

// ---- implémentation ----

type LuParLesCodes = TraceDe<typeof ContexteDuResultat.LU_PAR_LES_CODES>;

// La cible du code est prouvée. Pour l'ambulance, la partie terrestre n'est
// pas écartée : une réponse absente n'est pas un « Non ».
function etabli(
  [code, cible]: (typeof CODES)[number],
  trace: LuParLesCodes,
): boolean {
  const sansPartieTerrestre = code === "B" && trace.partieTerrestre === false;
  return trace.cibles[cible].isOui() && !sansPartieTerrestre;
}

// Le texte dont les codes sont exactement ceux de la trace. Sans aucun code
// établi, aucune phrase ne s'applique.
function motifDesCodes(
  textes: readonly TexteCode[],
  trace: LuParLesCodes,
): TexteCode | AucunTexte {
  const etablis = ContexteDuResultat.codes(trace);
  if (etablis.length === 0) return undefined;
  return ContexteDuResultat.motifExact(textes, etablis);
}

function memesCodes(
  codes: readonly string[],
  etablis: readonly string[],
): boolean {
  return (
    codes.length === etablis.length &&
    etablis.every((code) => codes.includes(code))
  );
}
