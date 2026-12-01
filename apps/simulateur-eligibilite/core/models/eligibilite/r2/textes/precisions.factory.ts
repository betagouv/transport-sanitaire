// Ce que les précisions lisent des réponses, et comment elles se bâtissent :
// les entrées qu'une précision choisit (`lues`), une clé qui n'existe que si
// sa valeur est prouvée (`cle`), et le séjour réel que R2 lit aussi. Leurs
// types sont dans `precisions.types.ts`.

import type { Condition, Reading } from "../../../../socle/index.ts";
import { given } from "../../questions/reponses.ts";
import type { Precisions } from "./precisions.types.ts";

// Un séjour réel : une entrée ou une sortie d'établissement (Q2.1.g), ou
// « déjà hospitalisé » coché hors HAD. Ni l'admission en HAD à domicile ni un
// séjour en HAD n'en sont un (TS1014-B01).
const UN_SEJOUR_REEL: Condition = given
  .question("Q2.1.g")
  .answer()
  .isOneOf("1_ENTREE", "2_SORTIE")
  .or(
    given
      .question("Q2.2.1")
      .answer()
      .checked("1_HOSPITALISATION")
      .and(given.question("Q2.2.1.cadre").answer().is("2_HAD").not()),
  );

// Les réponses que lisent les précisions.
const LUES = {
  soins: given.question("Q1.3").answer(),
  lienAld: given.question("Q1.3.b").answer(),
  dialyse: given.question("Q1.3.a").answer(),
  memeDeplacement: given.question("Q2.1.f").answer(),
  motif: given.question("Q2.1").answer(),
  sousType: given.question("Q2.1.g").answer(),
  autreCadre: given.question("Q2.2.1.b").answer(),
  serie: given.question("Q2.3.3").answer(),
  deplacement: given.question("Q2.5").answer(),
  transfert: given.question("Q2.6.a").answer(),
  tranche: given.question("Q2.7").answer(),
  convocation: given.question("Q2.10").answer(),
  appareil: given.question("Q2.10.b").answer(),
  sejourReel: UN_SEJOUR_REEL,
};

type Lues = typeof LUES;

/** La valeur de chaque réponse lue. */
export type Entrees = {
  [K in keyof Lues]: Lues[K] extends Reading<infer V> ? V : never;
};

export class PrecisionsFactory {
  /**
   * Un séjour réel : une entrée ou une sortie d'établissement (Q2.1.g), ou
   * « déjà hospitalisé » coché hors HAD. Ni l'admission en HAD à domicile ni un
   * séjour en HAD n'en sont un (TS1014-B01).
   */
  static readonly SEJOUR_REEL: Condition = UN_SEJOUR_REEL;

  /** Les seules entrées que lit une précision. */
  static lues<K extends keyof Lues>(...noms: K[]): Reading<Pick<Entrees, K>> {
    const choisies = Object.fromEntries(noms.map((nom) => [nom, LUES[nom]]));
    return given.all(choisies as Pick<Lues, K>) as Reading<Pick<Entrees, K>>;
  }

  /** Une clé n'existe que si sa valeur est prouvée : jamais `undefined`. */
  static cle<K extends keyof Precisions>(
    nom: K,
    valeur: Precisions[K],
  ): Partial<Precisions> {
    return valeur === undefined ? {} : { [nom]: valeur };
  }
}
