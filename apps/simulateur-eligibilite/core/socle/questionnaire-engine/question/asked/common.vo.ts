import type { Answer, Reminder, Unanswered } from "../question.types.ts";
import {
  type AnswerProblem,
  type NoError,
  stated,
} from "./answer-problem.vo.ts";

type FreeInput = undefined;

export type ShownUnder = {
  readonly question: string;
  readonly possibleAnswer?: string;
};

export type Revisit = { readonly label: string; readonly question: string };

export type AskedCommonData = {
  readonly id: string;
  readonly label: string;
  readonly hint?: string;
  readonly reminder?: Reminder;
  readonly optional?: boolean;
  readonly showsOptionalMention?: boolean;
  readonly under?: readonly ShownUnder[];
  readonly dropsItsAnchorWhenUnanswered?: boolean;
  readonly trackedAs?: string;
  readonly inconsistencies?: readonly string[];
  readonly revisits?: readonly Revisit[];
};

export class AskedCommon {
  readonly id: string;
  readonly label: string;
  readonly hint: string | undefined;
  readonly reminder: Reminder | undefined;
  readonly optional: boolean;
  readonly showsOptionalMention: boolean;
  readonly under: readonly ShownUnder[];
  readonly dropsItsAnchorWhenUnanswered: boolean;
  readonly trackedAs: string;
  readonly inconsistencies: readonly string[];
  readonly revisits: readonly Revisit[];

  constructor(data: AskedCommonData) {
    this.id = data.id;
    this.label = data.label;
    this.hint = data.hint;
    this.reminder = data.reminder;
    this.optional = data.optional ?? false;
    this.showsOptionalMention = data.showsOptionalMention ?? true;
    this.under = data.under ?? [];
    this.dropsItsAnchorWhenUnanswered =
      data.dropsItsAnchorWhenUnanswered ?? false;
    this.trackedAs = data.trackedAs ?? data.id;
    this.inconsistencies = data.inconsistencies ?? [];
    this.revisits = data.revisits ?? [];
  }

  kept(answer: Answer | Unanswered): Answer | Unanswered {
    return answer;
  }

  offeredValues(): readonly string[] | FreeInput {
    return undefined;
  }

  isAnsweredBy(answer: Answer | Unanswered): boolean {
    if (!this.isFilledBy(answer)) return false;
    return this.problemsWith(this.kept(answer)).length === 0;
  }

  isFilledBy(answer: Answer | Unanswered): boolean {
    const kept = this.kept(answer);
    if (kept === undefined) return this.optional;
    return this.formatProblemsWith(kept).length === 0;
  }

  problemsWith(answer: Answer | Unanswered): readonly AnswerProblem[] {
    const own = this.formatProblemsWith(answer);
    if (answer === undefined || own.length > 0) return own;
    return this.inconsistencies.map(stated);
  }

  formatProblemsWith(answer: Answer | Unanswered): readonly AnswerProblem[] {
    if (answer === undefined) return [];
    const problem = this.formatProblemOf(answer);
    return problem === undefined ? [] : [problem];
  }

  offersRestartOn(_answer: Answer | Unanswered): boolean {
    return false;
  }

  protected formatProblemOf(_answer: Answer): AnswerProblem | NoError {
    return undefined;
  }
}
