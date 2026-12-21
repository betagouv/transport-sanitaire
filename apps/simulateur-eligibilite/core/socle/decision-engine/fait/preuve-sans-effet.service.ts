import { DecisionDiagram } from "../decision-graph/decision-diagram.service.ts";
import type {
  DecisionGraphData,
  FaitValue,
} from "../decision-graph/decision-graph.vo.ts";
import { Fait } from "./fait.vo.ts";
import type { FaitSansEffet } from "./fait-declare.vo.ts";

const TAILLE_DU_CACHE = 64;

export class PreuveSansEffet {
  readonly #data: DecisionGraphData;
  readonly #diagram: DecisionDiagram;
  readonly #cache = new Map<string, Fait>();

  static of(data: DecisionGraphData): PreuveSansEffet {
    return new PreuveSansEffet(data);
  }

  private constructor(data: DecisionGraphData) {
    this.#data = data;
    this.#diagram = DecisionDiagram.of(data);
  }

  preuve(
    nom: string,
    declare: FaitSansEffet,
    etablis: Readonly<Record<string, FaitValue>>,
  ): Fait {
    const cache = this.#cache;
    const cle = `${nom}|${JSON.stringify(
      Object.entries(etablis).sort(([a], [b]) => a.localeCompare(b)),
    )}`;
    const connu = cache.get(cle);
    if (connu) return connu;
    const resultat = this.#calculer(declare, etablis);
    cache.set(cle, resultat);
    if (cache.size > TAILLE_DU_CACHE) {
      const premier = cache.keys().next().value;
      if (premier !== undefined) cache.delete(premier);
    }
    return resultat;
  }

  #calculer(
    declare: FaitSansEffet,
    etablis: Readonly<Record<string, FaitValue>>,
  ): Fait {
    const domaine = this.#domaine(declare.fait);
    const racines = this.#racines(declare.cibles);
    const fixed = this.#fixes(etablis);
    const fait = this.#rang(declare.fait);
    const [premiere, ...autres] = domaine as [string, ...string[]];
    const attendu = this.#restreindre(racines, fixed, fait, premiere);
    return this.#compare(declare.fait, racines, fixed, fait, autres, attendu);
  }

  #compare(
    nom: string,
    racines: readonly number[],
    fixed: ReadonlyMap<number, FaitValue>,
    fait: number,
    autres: readonly string[],
    attendu: readonly number[],
  ): Fait {
    for (const valeur of autres) {
      const obtenu = this.#restreindre(racines, fixed, fait, valeur);
      if (obtenu.some((id, rank) => id !== attendu[rank])) {
        return Fait.inconnu(
          `Les valeurs de « ${nom} » ne mènent pas toutes au même résultat.`,
        );
      }
    }
    return Fait.oui(
      `Toutes les valeurs de « ${nom} » mènent au même résultat.`,
    );
  }

  #domaine(fait: string): readonly string[] {
    const domaine = this.#data.domaines?.[fait];
    if (!domaine || domaine.length === 0) {
      throw new Error(
        `Le graphe ne porte pas les valeurs du fait « ${fait} ».`,
      );
    }
    return domaine;
  }

  #racines(cibles: readonly string[]): readonly number[] {
    return cibles.map((cible) => {
      const id = this.#data.rules[cible];
      if (id === undefined) {
        throw new Error(`Le graphe ne calcule pas la cible « ${cible} ».`);
      }
      return id;
    });
  }

  #rang(fait: string): number {
    const rang = this.#data.faits.indexOf(fait);
    if (rang < 0) {
      throw new Error(`Le graphe ne connaît pas le fait « ${fait} ».`);
    }
    return rang;
  }

  #fixes(
    etablis: Readonly<Record<string, FaitValue>>,
  ): ReadonlyMap<number, FaitValue> {
    const fixed = new Map<number, FaitValue>();
    for (const [nom, valeur] of Object.entries(etablis)) {
      const fait = this.#data.faits.indexOf(nom);
      if (fait >= 0) fixed.set(fait, valeur);
    }
    return fixed;
  }

  #restreindre(
    racines: readonly number[],
    fixed: ReadonlyMap<number, FaitValue>,
    fait: number,
    valeur: string,
  ): readonly number[] {
    const restreint = new Map(fixed);
    restreint.set(fait, valeur);
    const restrictor = this.#diagram.restrictorTo(restreint);
    return racines.map(restrictor);
  }
}
