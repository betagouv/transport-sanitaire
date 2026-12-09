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

const CODES = [
  ["H", "cible_hospitalisation_ou_seances_assimilees"],
  ["T", "cible_situation_at_mp"],
  ["A", "cible_ald_juridiquement_qualifiante_3_ou_4_degres"],
  ["M", "cible_mineur_ald_non_exonerante_reconnue"],
  ["B", "cible_mode_ambulance"],
] as const satisfies readonly (readonly [string, keyof Cibles])[];

export class ContexteDuResultat {
  static readonly LU_PAR_LES_CODES = CeQueLitUnBlocFactory.lecture({
    cibles: given.cibles(...CODES.map(([, cible]) => cible)),
  });

  static readonly LU = CeQueLitUnBlocFactory.lecture(
    {},
    ContexteDuResultat.LU_PAR_LES_CODES,
    LexiqueDuTexte.LU,
  );

  static codes(
    trace: TraceDe<typeof ContexteDuResultat.LU_PAR_LES_CODES>,
  ): readonly string[] {
    return CODES.filter((code) => etabli(code, trace)).map(([code]) => code);
  }

  static motif(
    issue: IssuePositive,
    trace: TraceDe<typeof ContexteDuResultat.LU_PAR_LES_CODES>,
  ): TexteCode | AucunTexte {
    return motifDesCodes(issue.contexts, trace);
  }

  static phrase(
    issue: IssuePositive,
    trace: TraceDe<typeof ContexteDuResultat.LU>,
  ): string | AucunTexte {
    const texte = ContexteDuResultat.motif(issue, trace)?.text;
    return texte && LexiqueDuTexte.texte(issue, trace, texte);
  }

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

  static motifExact(
    textes: readonly TexteCode[],
    etablis: readonly string[],
  ): TexteCode | AucunTexte {
    return textes.find(({ codes }) => memesCodes(codes, etablis));
  }
}

type LuParLesCodes = TraceDe<typeof ContexteDuResultat.LU_PAR_LES_CODES>;

function etabli(
  [code, cible]: (typeof CODES)[number],
  trace: LuParLesCodes,
): boolean {
  const sansPartieTerrestre = code === "B" && trace.partieTerrestre === false;
  return trace.cibles[cible].isOui() && !sansPartieTerrestre;
}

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
