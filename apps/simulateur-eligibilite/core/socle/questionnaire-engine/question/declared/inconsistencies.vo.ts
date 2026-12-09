import type {
  Condition,
  Context,
  Reading,
  Text,
} from "../../conditions/reading.vo.ts";
import { Reads } from "../../conditions/reads.vo.ts";
import type { Revisit } from "../asked/common.vo.ts";

export type Inconsistency = {
  readonly condition: Condition;
  readonly message: Text;
  readonly revisit?: Reading<readonly Revisit[]>;
};

type Stated = {
  readonly messages: readonly string[];
  readonly revisits: readonly Revisit[];
};

export class Inconsistencies {
  static none(): Inconsistencies {
    return new Inconsistencies([]);
  }

  readonly #all: readonly Inconsistency[];

  private constructor(all: readonly Inconsistency[]) {
    this.#all = all;
    Object.freeze(this);
  }

  with(inconsistency: Inconsistency): Inconsistencies {
    return new Inconsistencies([...this.#all, inconsistency]);
  }

  in(earlier: Context): Stated {
    const holding = this.#all.filter(({ condition }) => condition.in(earlier));
    const revisits = holding.flatMap(
      ({ revisit }) => revisit?.in(earlier) ?? [],
    );
    return {
      messages: holding.map(({ message }) =>
        typeof message === "string" ? message : message.in(earlier),
      ),
      revisits: revisits.filter(
        ({ question }, index) =>
          revisits.findIndex((other) => other.question === question) === index,
      ),
    };
  }

  get guards(): readonly Reading<unknown>[] {
    return this.#all.flatMap(({ condition, revisit }) =>
      revisit ? [condition, revisit] : [condition],
    );
  }

  get reads(): Reads | null {
    if (this.#all.length === 0) return null;
    return Reads.union(...this.guards.map(({ reads }) => reads));
  }
}
