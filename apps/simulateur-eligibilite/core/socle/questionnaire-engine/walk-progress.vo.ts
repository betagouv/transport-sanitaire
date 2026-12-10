import type { AskedQuestion } from "./question/asked/question.vo.ts";
import type {
  Answer,
  Unanswered,
  Validated,
} from "./question/question.types.ts";

type WalkProgressData = {
  readonly validated: Validated;
  readonly complete: boolean;
  readonly pending: readonly string[];
  readonly ruledOut: readonly string[];
  readonly setAside: readonly string[];
};

export class WalkProgress {
  static start(): WalkProgress {
    return new WalkProgress({
      validated: {},
      complete: true,
      pending: [],
      ruledOut: [],
      setAside: [],
    });
  }

  readonly validated: Validated;
  readonly complete: boolean;
  readonly pending: readonly string[];
  readonly #ruledOut: readonly string[];
  readonly #setAside: readonly string[];

  private constructor(data: WalkProgressData) {
    this.validated = data.validated;
    this.complete = data.complete;
    this.pending = data.pending;
    this.#ruledOut = data.ruledOut;
    this.#setAside = data.setAside;
    Object.freeze(this);
  }

  askedBefore(id: string): boolean {
    return id in this.validated || this.pending.includes(id);
  }

  notAsked(id: string, { ruledOut }: { ruledOut: boolean }): WalkProgress {
    return ruledOut
      ? this.#with({ ruledOut: [...this.#ruledOut, id] })
      : this.#with({ setAside: [...this.#setAside, id] });
  }

  asked(question: AskedQuestion, answer: Answer | Unanswered): WalkProgress {
    const complete = this.complete && question.isAnsweredBy(answer);
    if (!complete) {
      return this.#with({ complete, pending: [...this.pending, question.id] });
    }
    return this.#with({
      validated: {
        ...this.validated,
        [question.id]: validatedAs(question, answer),
      },
    });
  }

  inapplicable(): ReadonlySet<string> {
    const kept = new Set([
      ...Object.keys(this.validated),
      ...this.pending,
      ...this.#setAside,
    ]);
    return new Set(this.#ruledOut.filter((id) => !kept.has(id)));
  }

  #with(changes: Partial<WalkProgressData>): WalkProgress {
    return new WalkProgress({
      validated: this.validated,
      complete: this.complete,
      pending: this.pending,
      ruledOut: this.#ruledOut,
      setAside: this.#setAside,
      ...changes,
    });
  }
}

function validatedAs(question: AskedQuestion, answer: Answer | Unanswered) {
  const offered = question.offeredValues();
  const given = question.kept(answer);
  return {
    ...(offered && { offered }),
    ...(given !== undefined && { answer: given }),
  };
}
