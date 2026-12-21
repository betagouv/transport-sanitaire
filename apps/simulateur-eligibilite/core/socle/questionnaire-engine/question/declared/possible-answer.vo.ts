import type { Condition } from "../../conditions/reading.vo.ts";
import { Reads } from "../../conditions/reads.vo.ts";
import { QuestionnaireDeclarationError } from "../../questionnaire-declaration.error.ts";
import type { QuestionContext } from "../asked/context.vo.ts";
import type {
  NotOffered,
  OfferedPossibleAnswer,
  PossibleAnswerHelp,
} from "../possible-answer.types.ts";
import type { AnyQuestions } from "../question.types.ts";

type NoHelp = undefined;

export class DeclaredPossibleAnswer<
  Questions extends AnyQuestions,
  Cibles,
  Faits,
> {
  readonly #settings: PossibleAnswerSettings<Questions, Cibles, Faits>;

  constructor(settings: PossibleAnswerSettings<Questions, Cibles, Faits>) {
    this.#settings = settings;
  }

  get value(): string {
    return this.#settings.value;
  }

  get label(): string {
    return this.#settings.label;
  }

  get guardReads(): Reads {
    return Reads.union(
      ...this.#settings.conditions.map(({ reads }) => reads),
      ...(this.#settings.revealedBy
        ? [this.#settings.revealedBy.condition.reads]
        : []),
    );
  }

  description(
    description: string,
  ): DeclaredPossibleAnswer<Questions, Cibles, Faits> {
    return this.#with({ description });
  }

  offeredWhen(
    condition: Condition,
  ): DeclaredPossibleAnswer<Questions, Cibles, Faits> {
    return this.#with({
      conditions: [...this.#settings.conditions, condition],
    });
  }

  revealedBy(
    condition: Condition,
    action: string,
  ): DeclaredPossibleAnswer<Questions, Cibles, Faits> {
    return this.#with({ revealedBy: { condition, action } });
  }

  labelFrom(
    label: (context: Context<Questions, Cibles, Faits>) => string,
  ): DeclaredPossibleAnswer<Questions, Cibles, Faits> {
    return this.#with({ labelFrom: label });
  }

  blocks(message: string): DeclaredPossibleAnswer<Questions, Cibles, Faits> {
    return this.#with({ blocks: message });
  }

  offersRestart(): DeclaredPossibleAnswer<Questions, Cibles, Faits> {
    return this.#with({ offersRestart: true });
  }

  helpFrom(
    help: (
      context: Context<Questions, Cibles, Faits>,
    ) => PossibleAnswerHelp | NoHelp,
  ): DeclaredPossibleAnswer<Questions, Cibles, Faits> {
    return this.#with({ helpFrom: help });
  }

  offeredIn(
    context: Context<Questions, Cibles, Faits>,
  ): OfferedPossibleAnswer | NotOffered {
    const { value, description, blocks, conditions, revealedBy } =
      this.#settings;
    const offersRestart = blocks !== undefined && this.#settings.offersRestart;
    if (!conditions.every((condition) => condition.in(context)))
      return undefined;
    const help = this.#settings.helpFrom?.(context);
    const action = revealedBy?.condition.in(context)
      ? revealedBy.action
      : undefined;
    return {
      value,
      label: this.#settings.labelFrom?.(context) ?? this.#settings.label,
      ...(description !== undefined && { description }),
      ...(blocks !== undefined && { blocks }),
      ...(offersRestart && { offersRestart }),
      ...(help !== undefined && { help }),
      ...(action !== undefined && { revealedBy: action }),
    };
  }

  #with(changes: Partial<PossibleAnswerSettings<Questions, Cibles, Faits>>) {
    return new DeclaredPossibleAnswer({ ...this.#settings, ...changes });
  }
}

export class DeclaredPossibleAnswers<
  Questions extends AnyQuestions,
  Cibles,
  Faits,
> {
  readonly #options: readonly DeclaredPossibleAnswer<
    Questions,
    Cibles,
    Faits
  >[];
  readonly #order: readonly string[] | undefined;

  static of<Questions extends AnyQuestions, Cibles, Faits>(
    labels: Readonly<Record<string, string>>,
  ): DeclaredPossibleAnswers<Questions, Cibles, Faits> {
    return new DeclaredPossibleAnswers(
      possibleAnswersOf<Questions, Cibles, Faits>(labels),
    );
  }

  private constructor(
    possibleAnswers: readonly DeclaredPossibleAnswer<
      Questions,
      Cibles,
      Faits
    >[],
    order?: readonly string[],
  ) {
    this.#options = possibleAnswers;
    this.#order = order;
  }

  get labels(): Readonly<Record<string, string>> {
    return Object.fromEntries(
      this.#options.map(({ value, label }) => [value, label]),
    );
  }

  get guardReads(): Reads {
    return Reads.union(...this.#options.map(({ guardReads }) => guardReads));
  }

  settled(
    value: string,
    settle: (
      possibleAnswer: DeclaredPossibleAnswer<Questions, Cibles, Faits>,
    ) => DeclaredPossibleAnswer<Questions, Cibles, Faits>,
  ): DeclaredPossibleAnswers<Questions, Cibles, Faits> {
    const possibleAnswers = this.#options.map((possibleAnswer) =>
      possibleAnswer.value === value ? settle(possibleAnswer) : possibleAnswer,
    );
    return new DeclaredPossibleAnswers(possibleAnswers, this.#order);
  }

  ordered(
    values: readonly string[],
  ): DeclaredPossibleAnswers<Questions, Cibles, Faits> {
    return new DeclaredPossibleAnswers(this.#options, values);
  }

  offeredIn(
    context: Context<Questions, Cibles, Faits>,
    except?: string,
  ): OfferedPossibleAnswer[] {
    const values = this.#order ?? this.#options.map(({ value }) => value);
    return values
      .filter((value) => value !== except)
      .flatMap((value) => this.offeredOneIn(value, context) ?? []);
  }

  offeredOneIn(
    value: string,
    context: Context<Questions, Cibles, Faits>,
  ): OfferedPossibleAnswer | NotOffered {
    const possibleAnswer = this.#options.find((each) => each.value === value);
    return possibleAnswer?.offeredIn(context);
  }
}

type Context<Questions extends AnyQuestions, Cibles, Faits> = QuestionContext<
  Questions,
  Cibles,
  Faits
>;

type PossibleAnswerSettings<Questions extends AnyQuestions, Cibles, Faits> = {
  readonly value: string;
  readonly label: string;
  readonly conditions: readonly Condition[];
  readonly revealedBy?: {
    readonly condition: Condition;
    readonly action: string;
  };
  readonly description?: string;
  readonly blocks?: string;
  readonly offersRestart?: true;
  labelFrom?(context: Context<Questions, Cibles, Faits>): string;
  helpFrom?(
    context: Context<Questions, Cibles, Faits>,
  ): PossibleAnswerHelp | NoHelp;
};

function possibleAnswersOf<Questions extends AnyQuestions, Cibles, Faits>(
  labels: Readonly<Record<string, string>>,
): DeclaredPossibleAnswer<Questions, Cibles, Faits>[] {
  const values = Object.keys(labels);
  const integer = values.find((value) => /^(0|[1-9]\d*)$/.test(value));
  if (integer !== undefined) {
    throw new QuestionnaireDeclarationError(
      `« ${integer} » a l'air d'un entier : il passerait avant les autres options.`,
    );
  }
  return values.map(
    (value) =>
      new DeclaredPossibleAnswer({
        value,
        label: labels[value] ?? value,
        conditions: [],
      }),
  );
}
