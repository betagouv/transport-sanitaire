import type { Condition, Reading } from "../../../../socle/index.ts";
import { given } from "../../questions/reponses.ts";
import type { Precisions } from "./precisions.types.ts";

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

export type Entrees = {
  [K in keyof Lues]: Lues[K] extends Reading<infer V> ? V : never;
};

export class PrecisionsFactory {
  static readonly SEJOUR_REEL: Condition = UN_SEJOUR_REEL;

  static lues<K extends keyof Lues>(...noms: K[]): Reading<Pick<Entrees, K>> {
    const choisies = Object.fromEntries(noms.map((nom) => [nom, LUES[nom]]));
    return given.all(choisies as Pick<Lues, K>) as Reading<Pick<Entrees, K>>;
  }

  static cle<K extends keyof Precisions>(
    nom: K,
    valeur: Precisions[K],
  ): Partial<Precisions> {
    return valeur === undefined ? {} : { [nom]: valeur };
  }
}
