import type { OfferedPossibleAnswer } from "../possible-answer.types.ts";
import type {
  Answer,
  IncompatiblePossibleAnswers,
  Unanswered,
} from "../question.types.ts";
import {
  type AnswerProblem,
  MISSING,
  type NoError,
  stated,
} from "./answer-problem.vo.ts";
import { AskedCommon, type AskedCommonData } from "./common.vo.ts";

export type AskedSingleChoiceData = AskedCommonData & {
  readonly kind: "single choice";
  readonly possibleAnswers: readonly OfferedPossibleAnswer[];
  readonly dropdown?: boolean;
  readonly boldLabels?: boolean;
  readonly clearable?: boolean;
};

export class AskedSingleChoice extends AskedCommon {
  readonly kind = "single choice";
  readonly possibleAnswers: readonly OfferedPossibleAnswer[];
  readonly dropdown: boolean;
  readonly boldLabels: boolean;
  readonly clearable: boolean;

  constructor(data: AskedSingleChoiceData) {
    super(data);
    this.possibleAnswers = data.possibleAnswers;
    this.dropdown = data.dropdown ?? false;
    this.boldLabels = data.boldLabels ?? false;
    this.clearable = data.clearable ?? false;
  }

  override kept(answer: Answer | Unanswered): Answer | Unanswered {
    return typeof answer === "string" && this.offeredValues().includes(answer)
      ? answer
      : undefined;
  }

  override offeredValues(): readonly string[] {
    return this.possibleAnswers.map((possibleAnswer) => possibleAnswer.value);
  }

  override offersRestartOn(answer: Answer | Unanswered): boolean {
    return (
      typeof answer === "string" &&
      blockingOf(this.possibleAnswers, [answer])?.offersRestart === true
    );
  }

  protected override formatProblemOf(answer: Answer) {
    if (typeof answer !== "string" || answer.trim() === "") return MISSING;
    return blockOf(this.possibleAnswers, [answer]);
  }
}

export type AskedMultipleChoiceData = AskedCommonData & {
  readonly kind: "multiple choice";
  readonly possibleAnswers: readonly OfferedPossibleAnswer[];
  readonly revealedPossibleAnswers?: readonly OfferedPossibleAnswer[];
  readonly openedReveals?: readonly string[];
  readonly exclusivePossibleAnswer?: OfferedPossibleAnswer;
  readonly incompatiblePossibleAnswers?: readonly IncompatiblePossibleAnswers[];
};

export class AskedMultipleChoice extends AskedCommon {
  readonly kind = "multiple choice";
  readonly possibleAnswers: readonly OfferedPossibleAnswer[];
  readonly revealedPossibleAnswers: readonly OfferedPossibleAnswer[];
  readonly openedReveals: readonly string[];
  readonly exclusivePossibleAnswer: OfferedPossibleAnswer | undefined;
  readonly incompatiblePossibleAnswers: readonly IncompatiblePossibleAnswers[];

  constructor(data: AskedMultipleChoiceData) {
    super(data);
    this.possibleAnswers = data.possibleAnswers;
    this.revealedPossibleAnswers = data.revealedPossibleAnswers ?? [];
    this.openedReveals = data.openedReveals ?? [];
    this.exclusivePossibleAnswer = data.exclusivePossibleAnswer;
    this.incompatiblePossibleAnswers = data.incompatiblePossibleAnswers ?? [];
  }

  override kept(answer: Answer | Unanswered): Answer | Unanswered {
    if (!Array.isArray(answer)) return answer;
    const values = this.offeredValues();
    const offered = answer.filter((value) => values.includes(value));
    return offered.length > 0 ? offered : undefined;
  }

  override offeredValues(): readonly string[] {
    const exclusive = this.exclusivePossibleAnswer
      ? [this.exclusivePossibleAnswer]
      : [];
    const revealed = this.revealedPossibleAnswers.filter(
      ({ revealedBy }) =>
        revealedBy !== undefined && this.openedReveals.includes(revealedBy),
    );
    return [...this.possibleAnswers, ...revealed, ...exclusive].map(
      (possibleAnswer) => possibleAnswer.value,
    );
  }

  filtered({
    possibleAnswers,
    revealedPossibleAnswers,
    exclusivePossibleAnswer,
  }: {
    readonly possibleAnswers: readonly OfferedPossibleAnswer[];
    readonly revealedPossibleAnswers: readonly OfferedPossibleAnswer[];
    readonly exclusivePossibleAnswer: OfferedPossibleAnswer | undefined;
  }): AskedMultipleChoice {
    return new AskedMultipleChoice({
      kind: "multiple choice",
      id: this.id,
      label: this.label,
      hint: this.hint,
      reminder: this.reminder,
      optional: this.optional,
      under: this.under,
      inconsistencies: this.inconsistencies,
      revisits: this.revisits,
      possibleAnswers,
      revealedPossibleAnswers,
      openedReveals: this.openedReveals.filter((action) =>
        revealedPossibleAnswers.some(({ revealedBy }) => revealedBy === action),
      ),
      exclusivePossibleAnswer,
      incompatiblePossibleAnswers: this.incompatiblePossibleAnswers,
    });
  }

  override offersRestartOn(answer: Answer | Unanswered): boolean {
    return (
      Array.isArray(answer) &&
      blockingOf(this.possibleAnswers, answer)?.offersRestart === true
    );
  }

  protected override formatProblemOf(answer: Answer) {
    if (!Array.isArray(answer) || answer.length === 0)
      return { kind: "nothing checked" } as const;
    return (
      this.#incompatibilityOf(answer) ?? blockOf(this.possibleAnswers, answer)
    );
  }

  #incompatibilityOf(checked: readonly string[]): AnswerProblem | NoError {
    const incompatible = this.incompatiblePossibleAnswers.find(({ values }) =>
      values.every((value) => checked.includes(value)),
    );
    return incompatible && stated(incompatible.explanation);
  }
}

type NoneBlocks = undefined;

function blockingOf(
  possibleAnswers: readonly OfferedPossibleAnswer[],
  chosen: readonly string[],
): OfferedPossibleAnswer | NoneBlocks {
  return possibleAnswers.find(
    (possibleAnswer) =>
      possibleAnswer.blocks !== undefined &&
      chosen.includes(possibleAnswer.value),
  );
}

function blockOf(
  possibleAnswers: readonly OfferedPossibleAnswer[],
  chosen: readonly string[],
): AnswerProblem | NoError {
  const blocking = blockingOf(possibleAnswers, chosen);
  return blocking?.blocks === undefined ? undefined : stated(blocking.blocks);
}
