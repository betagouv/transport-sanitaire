// Ce qu'un bloc de R2 lit des cibles et des faits, et ce que tous
// lisent des réponses. Chaque bloc le déclare à côté de lui, comme un fait
// déclare ses questions (`CeQueLitUnBlocFactory.lecture`), et ne reçoit que ça :
//
//   static readonly LU = CeQueLitUnBlocFactory.lecture(
//     { cibles: given.cibles("cible_mode_id", "cible_fauteuil_roulant") },
//     VarianteDuResultat.LU_PAR_LA_PORTEE,
//   );
//   static cartes(issue, trace: TraceDe<typeof CartesEtBadges.LU>)
//
// Un texte qui en appelle un autre inclut sa déclaration : sans elle, ce qu'il
// reçoit n'a pas ce que l'autre lit, et le typage le refuse. Ce que R2 lit est
// donc l'union de ce que ses textes déclarent.

import type { ValueOf } from "../../../../socle/index.ts";
import type { Cibles } from "../../cibles/noms.constants.ts";
import type { Faits } from "../../faits/noms.constants.ts";
import type { Precisions } from "./precisions.types.ts";

export type CibleNom = keyof Cibles & string;
export type FaitNom = keyof Faits & string;

/** Ces cibles et ces faits, sous leur nom. */
export type Lu<C extends CibleNom, F extends FaitNom> = {
  readonly cibles: Pick<Cibles, C>;
  readonly faits: Pick<Faits, F>;
};

/** Ce que les blocs de R2 lisent des réponses, hors des faits et des cibles. */
export type ReponsesLues = {
  /**
   * Les numéros de Q1.2 réellement choisis, tels que les réponses les disent.
   * Vide si Q1.2 ne s'est pas posée (Q1.1 prouve alors qu'elle ne s'applique
   * pas). Jamais refaits depuis `fait_critere_tap`, qui les regroupe.
   */
  readonly criteres: readonly number[];
  /** La réponse à Q2.8.5, si elle est validée. */
  readonly permissionRepeated?: boolean;
  /**
   * La réponse à Q2.3.2.terrestre : le trajet en ligne régulière a une partie
   * terrestre, ou n'en a pas. Absente tant qu'elle n'est pas validée.
   */
  readonly partieTerrestre?: boolean;
  /**
   * Un séjour réel est prouvé. Ce n'est pas une clé de l'éditeur : un texte de
   * R2 le lit ici, plutôt que de redécouper l'identifiant du lexique.
   */
  readonly sejourReel?: true;
  readonly precisions: Precisions;
};

/** Ce que reçoit un bloc : ce qu'il déclare, et ce que R2 lit des réponses. */
export type TraceDe<Lit> = ValueOf<Lit> & ReponsesLues;
