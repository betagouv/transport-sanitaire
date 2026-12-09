import { Reads, type ValidatedAnswers } from "../questionnaire-engine/index.ts";

import { Fait } from "./fait/fait.vo.ts";
import { FaitContext } from "./fait/fait-context.vo.ts";
import type { FaitDeclare } from "./fait/fait-declare.vo.ts";

export type FaitsDeclares<Faits> = readonly {
  readonly [Nom in keyof Faits & string]: FaitDeclare<Nom, Faits[Nom]>;
}[keyof Faits & string][];

export class FaitCatalogue<Faits extends object> {
  readonly #names: readonly (keyof Faits & string)[];
  readonly #declares: ReadonlyMap<string, FaitDeclare<string, unknown>>;
  readonly #computing: string[] = [];

  constructor(
    names: readonly (keyof Faits & string)[],
    declares: FaitsDeclares<Faits>,
  ) {
    this.#names = names;
    this.#declares = indexed(names, declares);
  }

  get reads(): ReadonlyMap<keyof Faits & string, Reads> {
    return this.readsWith({});
  }

  readsWith(
    imposed: Partial<Record<keyof Faits & string, Reads>>,
  ): ReadonlyMap<keyof Faits & string, Reads> {
    return new Map(
      this.#names.map((name) => [
        name,
        Reads.union(
          this.#declares.get(name)?.reading.reads ?? Reads.none(),
          imposed[name] ?? Reads.none(),
        ),
      ]),
    );
  }

  read(validated: ValidatedAnswers, fixed: Partial<Faits> = {}): Faits {
    const faits = {} as Faits;
    const context = new FaitContext(validated, faits);
    const known = new Map<string, unknown>(Object.entries(fixed));
    for (const name of this.#names) {
      const declare = this.#declares.get(name) as FaitDeclare<string, unknown>;
      Object.defineProperty(faits, name, {
        enumerable: true,
        get: () => {
          if (!known.has(name))
            known.set(name, this.#computed(declare, context));
          return known.get(name);
        },
      });
    }
    return Object.freeze(faits);
  }

  assuming(faits: Faits, fait: string): Faits {
    const supposed = Fait.oui(`Supposé pour la garde : ${fait}.`);
    return { ...faits, [fait]: supposed };
  }

  #computed(declare: FaitDeclare<string, unknown>, context: FaitContext) {
    const computing = this.#computing;
    if (computing.includes(declare.nom))
      throw new Error(
        `« ${declare.nom} » se lit lui-même : ${[...computing, declare.nom].join(" → ")}.`,
      );
    computing.push(declare.nom);
    try {
      return declare.reading.in(context);
    } finally {
      computing.pop();
    }
  }
}

function indexed(
  names: readonly string[],
  declares: readonly FaitDeclare<string, unknown>[],
): ReadonlyMap<string, FaitDeclare<string, unknown>> {
  const all = new Map<string, FaitDeclare<string, unknown>>();
  for (const declare of declares) {
    if (!names.includes(declare.nom))
      throw new Error(`« ${declare.nom} » n'est pas un fait du modèle.`);
    if (all.has(declare.nom))
      throw new Error(`« ${declare.nom} » se déclare deux fois.`);
    all.set(declare.nom, declare);
  }
  const missing = names.filter((name) => !all.has(name));
  if (missing.length > 0)
    throw new Error(`Ces faits ne sont pas déclarés : ${missing.join(", ")}.`);
  return all;
}
