// La lecture d'un bloc de R2 : ce qu'il lit des cibles et des faits, et ce que
// lisent les textes qu'il appelle. Le type de ce qu'il reçoit s'en tire
// (`TraceDe`, dans `ce-que-lit-un-bloc.types.ts`).

import { Reading } from "../../../../socle/index.ts";
import type { Cibles } from "../../cibles/noms.constants.ts";
import type { Faits } from "../../faits/noms.constants.ts";
import { given } from "../../questions/reponses.ts";
import type { CibleNom, FaitNom, Lu } from "./ce-que-lit-un-bloc.types.ts";

export class CeQueLitUnBlocFactory {
  /**
   * Ce que lit un texte : ses cibles, ses faits, et ce que lisent les textes
   * qu'il appelle.
   */
  static lecture<
    C extends CibleNom = never,
    F extends FaitNom = never,
    const Avec extends readonly Reading<Lu<never, never>>[] = [],
  >(
    lit: {
      readonly cibles?: Reading<Pick<Cibles, C>>;
      readonly faits?: Reading<Pick<Faits, F>>;
    },
    ...avec: Avec
  ): Reading<Lu<C | CiblesDe<Avec[number]>, F | FaitsDe<Avec[number]>>> {
    const propre = given.all({
      cibles: lit.cibles ?? RIEN,
      faits: lit.faits ?? RIEN,
    });
    const parts = [propre, ...avec];
    return given
      .all(Object.fromEntries(parts.map((part, rang) => [rang, part])))
      .compute((lus) => reunis(Object.values(lus))) as Reading<
      Lu<C | CiblesDe<Avec[number]>, F | FaitsDe<Avec[number]>>
    >;
  }
}

// ---- implémentation ----

type CiblesDe<Lit> =
  Lit extends Reading<{ cibles: infer Lues }> ? keyof Lues & CibleNom : never;
type FaitsDe<Lit> =
  Lit extends Reading<{ faits: infer Lus }> ? keyof Lus & FaitNom : never;

const RIEN = Reading.constant({});

function reunis(lus: readonly Lu<never, never>[]): Lu<never, never> {
  return {
    cibles: Object.assign({}, ...lus.map((lu) => lu.cibles)),
    faits: Object.assign({}, ...lus.map((lu) => lu.faits)),
  };
}
