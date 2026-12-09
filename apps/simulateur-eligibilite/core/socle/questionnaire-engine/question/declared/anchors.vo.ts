import type { Condition, Context } from "../../conditions/reading.vo.ts";
import type { ShownUnder } from "../asked/common.vo.ts";

type AnchorOptions = { readonly while?: Condition };

export type UnderArgs<Given> = [Given] extends [boolean]
  ? [options?: AnchorOptions]
  : [
      possibleAnswer: Given extends readonly (infer O)[]
        ? O & string
        : Given & string,
      options?: AnchorOptions,
    ];

type Anchor = ShownUnder & AnchorOptions;

export class Anchors {
  static none(): Anchors {
    return new Anchors([]);
  }

  readonly #all: readonly Anchor[];

  private constructor(all: readonly Anchor[]) {
    this.#all = all;
    Object.freeze(this);
  }

  with(question: string, where: readonly unknown[]): Anchors {
    const [first, second] = where;
    const options = (typeof first === "string" ? second : first) as
      | AnchorOptions
      | undefined;
    const anchor: Anchor = {
      question,
      ...(typeof first === "string" && { possibleAnswer: first }),
      ...(options?.while && { while: options.while }),
    };
    return new Anchors([...this.#all, anchor]);
  }

  get places(): readonly ShownUnder[] {
    return this.#all.map(({ while: _, ...place }) => place);
  }

  get conditions(): readonly Condition[] {
    return this.#all.flatMap((anchor) => anchor.while ?? []);
  }

  in(context: Context): readonly ShownUnder[] {
    return this.#all
      .filter((anchor) => anchor.while?.in(context) ?? true)
      .map(({ while: _, ...place }) => place);
  }
}
