import Engine, { type RawPublicodes } from "publicodes";
import { Cible } from "./cible.vo.ts";
import type { DecisionEngine } from "./decision-engine.port.ts";
import type { Fait } from "./fait/fait.vo.ts";

export type Rules = RawPublicodes<string>;

type AnyFaits = Readonly<Record<string, Fait<boolean | number | string>>>;

export class PublicodesDecisionEngine<
  Faits extends AnyFaits,
  Cibles extends Readonly<Record<string, Cible>>,
> implements DecisionEngine<Faits, Cibles>
{
  readonly #evaluations: Evaluations;
  readonly #cibles: readonly (keyof Cibles & string)[];

  constructor(rules: Rules, cibles: readonly (keyof Cibles & string)[]) {
    this.#evaluations = new Evaluations(rules);
    this.#cibles = cibles;
  }

  cibles(faits: Faits): Cibles {
    return Object.fromEntries(
      this.#cibles.map((nom) => [nom, this.#evaluations.of(faits, nom)]),
    ) as Cibles;
  }

  cible<Nom extends keyof Cibles>(faits: Faits, nom: Nom): Cibles[Nom] {
    return this.#evaluations.of(faits, nom as string) as Cibles[Nom];
  }

  lazyCibles(faits: Faits): Cibles {
    return lazily(this.#cibles, (nom) => this.#evaluations.of(faits, nom));
  }
}

type Situation = ReturnType<typeof faitsEtablis>;

class Evaluations {
  static readonly #SITUATIONS_GARDEES = 64;
  readonly #rules: Rules;
  readonly #known = new Map<string, Map<string, Cible>>();
  #engine: Engine | undefined;
  #current: string | undefined;

  constructor(rules: Rules) {
    this.#rules = rules;
  }

  of(faits: AnyFaits, nom: string): Cible {
    const situation = faitsEtablis(faits);
    const key = JSON.stringify(situation);
    const cibles = this.#ciblesOf(key);
    const known = cibles.get(nom);
    if (known) return known;
    const cible = cibleOf(this.#engineOn(situation, key), nom);
    cibles.set(nom, cible);
    return cible;
  }

  #ciblesOf(key: string): Map<string, Cible> {
    const known = this.#known.get(key);
    if (known) return known;
    if (this.#known.size >= Evaluations.#SITUATIONS_GARDEES)
      this.#known.clear();
    const cibles = new Map<string, Cible>();
    this.#known.set(key, cibles);
    return cibles;
  }

  #engineOn(situation: Situation, key: string): Engine {
    this.#engine ??= new Engine(this.#rules);
    if (this.#current !== key) {
      this.#engine.setSituation(situation);
      this.#current = key;
    }
    return this.#engine;
  }
}

function lazily<Values>(
  keys: readonly string[],
  compute: (key: string) => unknown,
): Values {
  const values = new Map<string, unknown>();
  const lazy = {};
  for (const key of keys) {
    Object.defineProperty(lazy, key, {
      enumerable: true,
      get: () => {
        if (!values.has(key)) values.set(key, compute(key));
        return values.get(key);
      },
    });
  }
  return lazy as Values;
}

function cibleOf(engine: Engine, nom: string): Cible {
  return Cible.of(
    engine.evaluate(nom).nodeValue as boolean | string | null | undefined,
  );
}

function faitsEtablis(faits: AnyFaits) {
  return Object.fromEntries(
    Object.entries(faits).flatMap(([fait, { value }]) =>
      value === undefined ? [] : [[fait, asRuleValue(value)]],
    ),
  );
}

function asRuleValue(value: boolean | number | string): string | number {
  if (typeof value === "boolean") return value ? "oui" : "non";
  if (typeof value === "string") return `'${value}'`;
  return value;
}
