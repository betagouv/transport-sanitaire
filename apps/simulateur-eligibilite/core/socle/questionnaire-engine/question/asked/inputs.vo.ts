import type { Answer, Unanswered } from "../question.types.ts";
import {
  type AnswerProblem,
  MISSING,
  type NoError,
  stated,
} from "./answer-problem.vo.ts";
import { AskedCommon, type AskedCommonData } from "./common.vo.ts";

export type AskedNumberData = AskedCommonData & {
  readonly kind: "number";
  readonly min?: number;
  readonly max?: number;
  readonly integer?: boolean;
  readonly unit?: string;
};

export class AskedNumber extends AskedCommon {
  readonly kind = "number";
  readonly min: number | undefined;
  readonly max: number | undefined;
  readonly integer: boolean;
  readonly unit: string | undefined;

  constructor(data: AskedNumberData) {
    super(data);
    this.min = data.min;
    this.max = data.max;
    this.integer = data.integer ?? false;
    this.unit = data.unit;
  }

  protected override formatProblemOf(answer: Answer): AnswerProblem | NoError {
    if (typeof answer !== "number" || !Number.isFinite(answer))
      return { kind: "not a number" };
    if (this.integer && !Number.isInteger(answer))
      return { kind: "not an integer" };
    const { min, max } = this;
    if (min !== undefined && answer < min) return { kind: "number below", min };
    if (max !== undefined && answer > max) return { kind: "number above", max };
    return undefined;
  }
}

export type AskedTextData = AskedCommonData & {
  readonly kind: "text" | "long text";
  readonly missingMessage?: string;
};

export class AskedText extends AskedCommon {
  readonly kind: "text" | "long text";
  readonly #missing: AnswerProblem;

  constructor(data: AskedTextData) {
    super(data);
    this.kind = data.kind;
    this.#missing = data.missingMessage ? stated(data.missingMessage) : MISSING;
  }

  protected override formatProblemOf(answer: Answer) {
    return typeof answer === "string" && answer.trim() !== ""
      ? undefined
      : this.#missing;
  }
}

export type IsoDate = string;

export type AskedDateData = AskedCommonData & {
  readonly kind: "date" | "datetime";
  readonly min?: IsoDate;
  readonly max?: IsoDate;
};

export class AskedDate extends AskedCommon {
  readonly kind: "date" | "datetime";
  readonly min: IsoDate | undefined;
  readonly max: IsoDate | undefined;

  constructor(data: AskedDateData) {
    super(data);
    this.kind = data.kind;
    this.min = data.min;
    this.max = data.max;
  }

  protected override formatProblemOf(answer: Answer): AnswerProblem | NoError {
    if (typeof answer !== "string" || answer.trim() === "") return MISSING;
    if (!isRealDate(answer, this.kind)) return { kind: "invalid date" };
    const { min, max } = this;
    if (min !== undefined && answer < min) return { kind: "date before", min };
    if (max !== undefined && answer > max) return { kind: "date after", max };
    return undefined;
  }
}

export type AskedCheckboxData = AskedCommonData & {
  readonly kind: "checkbox";
  readonly box?: string;
};

export class AskedCheckbox extends AskedCommon {
  readonly kind = "checkbox";
  readonly box?: string;

  constructor(data: AskedCheckboxData) {
    super(data);
    this.box = data.box;
  }

  override kept(answer: Answer | Unanswered): Answer | Unanswered {
    return typeof answer === "boolean" ? answer : undefined;
  }
}

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DATE_AND_TIME =
  /^(\d{4})-(\d{2})-(\d{2})T([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

function isRealDate(answer: string, kind: "date" | "datetime"): boolean {
  const match = (kind === "date" ? DATE : DATE_AND_TIME).exec(answer);
  if (!match) return false;
  const [year, month, day] = match.slice(1, 4).map(Number) as [
    number,
    number,
    number,
  ];
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}
