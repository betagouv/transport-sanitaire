import { Reads, type ValidatedAnswers } from "../questionnaire-engine/index.ts";
import type {
  DecisionGraphData,
  FaitValue,
} from "./decision-graph/decision-graph.vo.ts";
import { Fait } from "./fait/fait.vo.ts";
import { FaitContext } from "./fait/fait-context.vo.ts";
import type { FaitDeclare, FaitSansEffet } from "./fait/fait-declare.vo.ts";
import { PreuveSansEffet } from "./fait/preuve-sans-effet.service.ts";

export type FaitsDeclares<Faits> = readonly {
  readonly [Nom in keyof Faits & string]: FaitDeclare<Nom, Faits[Nom]>;
}[keyof Faits & string][];

export class FaitCatalogue<Faits extends object> {
  readonly #names: readonly (keyof Faits & string)[];
  readonly #declares: ReadonlyMap<string, FaitDeclare<string, unknown>>;
  readonly #graph: DecisionGraphData | undefined;
  readonly #preuve: PreuveSansEffet | undefined;
  readonly #computing: string[] = [];

  constructor(
    names: readonly (keyof Faits & string)[],
    declares: FaitsDeclares<Faits>,
    graph?: DecisionGraphData,
  ) {
    this.#names = names;
    this.#declares = indexed(names, declares);
    this.#graph = graph;
    this.#preuve = graph ? PreuveSansEffet.of(graph) : undefined;
  }

  get reads(): ReadonlyMap<keyof Faits & string, Reads> {
    return this.readsWith({});
  }

  readsWith(
    imposed: Partial<Record<keyof Faits & string, Reads>>,
  ): ReadonlyMap<keyof Faits & string, Reads> {
    const directs = new Map(
      this.#names.map((name) => {
        const declare = this.#declares.get(name);
        return [
          name,
          declare?.sansEffet
            ? Reads.none()
            : Reads.union(
                declare?.reading.reads ?? Reads.none(),
                imposed[name] ?? Reads.none(),
              ),
        ] as const;
      }),
    );
    const tousLesFaits = Reads.union(...directs.values());
    return new Map(
      this.#names.map((name) => [
        name,
        this.#declares.get(name)?.sansEffet
          ? tousLesFaits
          : (directs.get(name) ?? Reads.none()),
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
      return declare.sansEffet
        ? this.#sansEffet(declare, declare.sansEffet, context)
        : declare.reading.in(context);
    } finally {
      computing.pop();
    }
  }

  #sansEffet(
    declare: FaitDeclare<string, unknown>,
    sansEffet: FaitSansEffet,
    context: FaitContext,
  ): Fait {
    const preuve = this.#preuve;
    if (!preuve) {
      throw new Error(
        `Le fait « ${declare.nom} » se prouve par le graphe, absent du catalogue.`,
      );
    }
    const valeur = context.fait(sansEffet.fait) as Fait | undefined;
    if (valeur?.value !== undefined) {
      return Fait.inconnu(
        `Le fait « ${sansEffet.fait} » est établi : aucune preuve n'est nécessaire.`,
      );
    }
    const etablis: Record<string, FaitValue> = {};
    for (const nom of this.#graph?.faits ?? []) {
      if (nom === sansEffet.fait || nom === declare.nom) continue;
      const fait = context.fait(nom) as Fait | undefined;
      const v = fait?.value;
      if (typeof v === "boolean" || typeof v === "string") etablis[nom] = v;
    }
    return preuve.preuve(declare.nom, sansEffet, etablis);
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
