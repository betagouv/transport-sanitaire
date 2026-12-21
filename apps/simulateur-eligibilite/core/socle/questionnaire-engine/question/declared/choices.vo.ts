import type { Reads } from "../../conditions/reads.vo.ts";
import { AskedMultipleChoice, AskedSingleChoice } from "../asked/choices.vo.ts";
import type { AskedCommonData } from "../asked/common.vo.ts";
import type { QuestionContext } from "../asked/context.vo.ts";
import type {
  AnyQuestions,
  IncompatiblePossibleAnswers,
} from "../question.types.ts";
import {
  type DeclaredPossibleAnswer,
  DeclaredPossibleAnswers,
} from "./possible-answer.vo.ts";
import { DeclaredQuestion } from "./question.vo.ts";
import type { CommonSettings } from "./settings.types.ts";

export class DeclaredSingleChoice<
  Questions extends AnyQuestions,
  Cibles,
  Faits,
  Reading extends string,
  Id extends string = string,
> extends DeclaredQuestion<
  Questions,
  Cibles,
  Faits,
  SingleOwn<Questions, Cibles, Faits>,
  Id,
  Reading
> {
  readonly kind = "single choice";

  possibleAnswers<const Labels extends Readonly<Record<string, string>>>(
    labels: Labels,
  ): DeclaredSingleChoice<Questions, Cibles, Faits, keyof Labels & string, Id> {
    const possibleAnswers = DeclaredPossibleAnswers.of<
      Questions,
      Cibles,
      Faits
    >(labels);
    return new DeclaredSingleChoice(this.settings, {
      ...this.own,
      possibleAnswers,
    });
  }

  get labels(): Readonly<Record<Reading, string>> {
    return this.own.possibleAnswers.labels;
  }

  possibleAnswer(
    value: Reading,
    settle: Settle<Questions, Cibles, Faits>,
  ): this {
    return this.withOwn({
      possibleAnswers: this.own.possibleAnswers.settled(value, settle),
    });
  }

  order(...values: Reading[]): this {
    return this.withOwn({
      possibleAnswers: this.own.possibleAnswers.ordered(values),
    });
  }

  dropdown(): this {
    return this.withOwn({ dropdown: true });
  }

  boldLabels(): this {
    return this.withOwn({ boldLabels: true });
  }

  clearable(): this {
    return this.withOwn({ clearable: true });
  }

  protected override askedWith(
    common: AskedCommonData,
    context: QuestionContext<Questions, Cibles, Faits>,
  ) {
    const { possibleAnswers, dropdown, boldLabels, clearable } = this.own;
    return new AskedSingleChoice({
      ...common,
      kind: this.kind,
      dropdown,
      boldLabels,
      clearable,
      possibleAnswers: possibleAnswers.offeredIn(context),
    });
  }

  protected override ownGuardReads(): Reads {
    return this.own.possibleAnswers.guardReads;
  }

  protected override rebuilt(
    settings: CommonSettings<Questions, Cibles, Faits>,
    own: SingleOwn<Questions, Cibles, Faits>,
  ) {
    return new DeclaredSingleChoice(settings, own) as this;
  }
}

export class DeclaredMultipleChoice<
  Questions extends AnyQuestions,
  Cibles,
  Faits,
  Reading extends string,
  Id extends string = string,
> extends DeclaredQuestion<
  Questions,
  Cibles,
  Faits,
  MultipleOwn<Questions, Cibles, Faits>,
  Id,
  readonly Reading[]
> {
  readonly kind = "multiple choice";

  possibleAnswers<const Labels extends Readonly<Record<string, string>>>(
    labels: Labels,
  ): DeclaredMultipleChoice<
    Questions,
    Cibles,
    Faits,
    keyof Labels & string,
    Id
  > {
    const possibleAnswers = DeclaredPossibleAnswers.of<
      Questions,
      Cibles,
      Faits
    >(labels);
    return new DeclaredMultipleChoice(this.settings, {
      ...this.own,
      possibleAnswers,
    });
  }

  get labels(): Readonly<Record<Reading, string>> {
    return this.own.possibleAnswers.labels;
  }

  possibleAnswer(
    value: Reading,
    settle: Settle<Questions, Cibles, Faits>,
  ): this {
    return this.withOwn({
      possibleAnswers: this.own.possibleAnswers.settled(value, settle),
    });
  }

  order(...values: Reading[]): this {
    return this.withOwn({
      possibleAnswers: this.own.possibleAnswers.ordered(values),
    });
  }

  exclusive(value: Reading): this {
    return this.withOwn({ exclusive: value });
  }

  incompatible(first: Reading, second: Reading, explanation: string): this {
    const incompatible = { values: [first, second] as const, explanation };
    return this.withOwn({
      incompatible: [...this.own.incompatible, incompatible],
    });
  }

  protected override askedWith(
    common: AskedCommonData,
    context: QuestionContext<Questions, Cibles, Faits>,
  ) {
    const { possibleAnswers, exclusive, incompatible } = this.own;
    const offered = possibleAnswers.offeredIn(context, exclusive);
    const revealed = offered.filter(
      (possibleAnswer) => possibleAnswer.revealedBy !== undefined,
    );
    const actions = [
      ...new Set(revealed.map(({ revealedBy }) => revealedBy as string)),
    ];
    return new AskedMultipleChoice({
      ...common,
      kind: this.kind,
      possibleAnswers: offered.filter(
        (possibleAnswer) => possibleAnswer.revealedBy === undefined,
      ),
      revealedPossibleAnswers: revealed,
      openedReveals: actions.filter((action) =>
        context.actionOpen(this.id, action),
      ),
      exclusivePossibleAnswer:
        exclusive === undefined
          ? undefined
          : possibleAnswers.offeredOneIn(exclusive, context),
      incompatiblePossibleAnswers: incompatible,
    });
  }

  protected override ownGuardReads(): Reads {
    return this.own.possibleAnswers.guardReads;
  }

  protected override rebuilt(
    settings: CommonSettings<Questions, Cibles, Faits>,
    own: MultipleOwn<Questions, Cibles, Faits>,
  ) {
    return new DeclaredMultipleChoice(settings, own) as this;
  }
}

export type SingleOwn<Questions extends AnyQuestions, Cibles, Faits> = {
  readonly possibleAnswers: DeclaredPossibleAnswers<Questions, Cibles, Faits>;
  readonly dropdown?: boolean;
  readonly boldLabels?: boolean;
  readonly clearable?: boolean;
};

export type MultipleOwn<Questions extends AnyQuestions, Cibles, Faits> = {
  readonly possibleAnswers: DeclaredPossibleAnswers<Questions, Cibles, Faits>;
  readonly exclusive?: string;
  readonly incompatible: readonly IncompatiblePossibleAnswers[];
};

type Settle<Questions extends AnyQuestions, Cibles, Faits> = (
  possibleAnswer: DeclaredPossibleAnswer<Questions, Cibles, Faits>,
) => DeclaredPossibleAnswer<Questions, Cibles, Faits>;
