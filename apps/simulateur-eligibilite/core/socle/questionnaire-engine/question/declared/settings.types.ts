import type { Condition } from "../../conditions/reading.vo.ts";
import type { Pipeline, QuestionContext } from "../asked/context.vo.ts";
import type { Dependency } from "../dependency.vo.ts";
import type { AnyQuestions, Reminder } from "../question.types.ts";
import type { Anchors } from "./anchors.vo.ts";
import type { Inconsistencies } from "./inconsistencies.vo.ts";

export type NothingComputed = undefined;

export type CommonSettings<Questions extends AnyQuestions, Cibles, Faits> = {
  readonly id: string;
  readonly label: string;
  readonly pipeline: Pipeline<Faits, Cibles>;
  readonly conditions: readonly Condition[];
  readonly inconsistencies: Inconsistencies;
  readonly dependsOn: readonly Dependency[];
  readonly hint?: string;
  readonly reminder?: Reminder;
  readonly optional?: boolean;
  readonly withoutOptionalMention?: boolean;
  readonly requiredWhen?: Condition;
  readonly alwaysAsked?: boolean;
  readonly offersOnlyWhatMatters?: true;
  readonly laterPlace?: boolean;
  readonly dropsItsAnchorWhenUnanswered?: boolean;
  readonly trackedAsItsAnchor?: boolean;
  readonly under?: Anchors;
  labelFrom?(context: QuestionContext<Questions, Cibles, Faits>): string;
  hintFrom?(context: QuestionContext<Questions, Cibles, Faits>): string;
  reminderFrom?(
    context: QuestionContext<Questions, Cibles, Faits>,
  ): Reminder | NothingComputed;
};
