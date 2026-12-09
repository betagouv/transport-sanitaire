import type { Cible, Fait } from "../../../socle/index.ts";
import type { Cibles, ModeId } from "./noms.constants.ts";

export type Composition =
  | "sans objet"
  | "inconnue"
  | "ligne régulière seule"
  | "terrestre seule"
  | "mixte";

export type PartieTerrestre = "prevue" | "absente" | "inconnue";

type Preuves = {
  readonly support: Cibles["cible_support_id"];
  readonly ligneReguliere: Fait;
  readonly partieTerrestre: PartieTerrestre;
  readonly mode: Cibles["cible_mode_id"];
};

type SansMode = null;

export class CompositionDuTransport {
  static of(preuves: Preuves): CompositionDuTransport {
    return new CompositionDuTransport(
      compositionDe(preuves),
      preuves.mode.value ?? null,
    );
  }

  static partieTerrestreDe(reponse: {
    is(possibleAnswer: "1_OUI" | "2_NON"): boolean;
  }): PartieTerrestre {
    if (reponse.is("1_OUI")) return "prevue";
    return reponse.is("2_NON") ? "absente" : "inconnue";
  }

  readonly composition: Composition;
  readonly modeTerrestre: ModeId | SansMode;

  private constructor(composition: Composition, mode: ModeId | SansMode) {
    this.composition = composition;
    this.modeTerrestre = AVEC_UN_MODE.includes(composition) ? mode : null;
    Object.freeze(this);
  }
}

const AVEC_UN_MODE: readonly Composition[] = ["terrestre seule", "mixte"];

function sansValeur(cible: Cible<string>): boolean {
  return cible.isInconnue() || cible.isSansObjet();
}

function compositionDe(preuves: Preuves): Composition {
  const { support, ligneReguliere, partieTerrestre, mode } = preuves;
  if (support.is("AUCUN")) return "sans objet";
  if (sansValeur(support)) return "inconnue";
  if (ligneReguliere.isOui()) return avecLaLigne(partieTerrestre, mode);
  const terrestre = ligneReguliere.isNon() && !sansValeur(mode);
  return terrestre ? "terrestre seule" : "inconnue";
}

function avecLaLigne(
  partieTerrestre: PartieTerrestre,
  mode: Cibles["cible_mode_id"],
): Composition {
  if (partieTerrestre === "absente") return "ligne régulière seule";
  const mixte = partieTerrestre === "prevue" && !sansValeur(mode);
  return mixte ? "mixte" : "inconnue";
}
