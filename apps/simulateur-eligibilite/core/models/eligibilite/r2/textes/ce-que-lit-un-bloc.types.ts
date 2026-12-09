import type { ValueOf } from "../../../../socle/index.ts";
import type { Cibles } from "../../cibles/noms.constants.ts";
import type { Faits } from "../../faits/noms.constants.ts";
import type { Precisions } from "./precisions.types.ts";

export type CibleNom = keyof Cibles & string;
export type FaitNom = keyof Faits & string;

export type Lu<C extends CibleNom, F extends FaitNom> = {
  readonly cibles: Pick<Cibles, C>;
  readonly faits: Pick<Faits, F>;
};

export type ReponsesLues = {
  readonly criteres: readonly number[];
  readonly permissionRepeated?: boolean;
  readonly partieTerrestre?: boolean;
  readonly sejourReel?: true;
  readonly precisions: Precisions;
};

export type TraceDe<Lit> = ValueOf<Lit> & ReponsesLues;
