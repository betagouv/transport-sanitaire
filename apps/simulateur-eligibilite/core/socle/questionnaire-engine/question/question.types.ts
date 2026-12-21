import type { Condition } from "../conditions/reading.vo.ts";
import type { Reads } from "../conditions/reads.vo.ts";
import type { AddressData } from "./address.vo.ts";
import type { SeenAnswers } from "./asked/context.vo.ts";
import type { AskedQuestion } from "./asked/question.vo.ts";
import type { Dependency } from "./dependency.vo.ts";

export type Answer =
  | string
  | number
  | boolean
  | readonly string[]
  | AddressData;

export type Unanswered = undefined;

export type NotAsked = undefined;

export type AnyQuestions = Readonly<Record<string, Answer>>;

export type Answered<Given extends Answer = Answer> = {
  readonly id: string;
  readonly "~answer": Given;
};

export type AnswerOf<Declared extends Answered> = Declared["~answer"];

export type QuestionRef<Questions extends AnyQuestions> =
  | (keyof Questions & string)
  | Answered;

export type AnswerOfRef<Questions extends AnyQuestions, Ref> =
  Ref extends Answered<infer Given>
    ? Given
    : Ref extends keyof Questions
      ? Questions[Ref]
      : never;

export type ReadByObject = Readonly<Record<never, Answer>>;

export type AnswersOf<
  Part extends {
    readonly pages: readonly { readonly questions: readonly unknown[] }[];
  },
> = {
  readonly [Declared in Part["pages"][number]["questions"][number] as Declared extends Answered
    ? Declared["id"]
    : never]: Declared extends Answered<infer Given> ? Given : never;
};

export type Answers<Questions extends AnyQuestions = AnyQuestions> = Readonly<
  Partial<Questions>
>;

export type SeenCibles = Readonly<Record<string, { readonly value: unknown }>>;

export type Validated<Questions extends AnyQuestions = AnyQuestions> = {
  readonly [Id in keyof Questions]?: {
    readonly offered?: readonly string[];
    readonly answer?: Questions[Id];
  };
};

export type Reminder =
  | string
  | ReadonlyArray<{ readonly label: string; readonly value: string }>;

export type IncompatiblePossibleAnswers = {
  readonly values: readonly [string, string];
  readonly explanation: string;
};

export type AnswerSwap = {
  readonly trigger: string;
  readonly condition: Condition;
  readonly pairs: readonly (readonly [string, string])[];
};

export type Question<
  Questions extends AnyQuestions = AnyQuestions,
  Cibles = SeenCibles | undefined,
> = {
  readonly id: keyof Questions & string;
  readonly kind: AskedQuestion["kind"];
  readonly dependencies: readonly Dependency[];
  readonly guardReads: Reads;
  readonly conditionReads: Reads;
  readonly inconsistencyReads: Reads | null;
  readonly requirementReads: Reads | null;
  readonly isAlwaysAsked: boolean;
  readonly filtersOptions: boolean;
  readonly isLaterPlace: boolean;
  askedIn(
    seen: SeenAnswers<Questions, Cibles>,
    earlier: SeenAnswers<Questions, Cibles>,
  ): AskedQuestion | NotAsked;
};

export type Page<
  Questions extends AnyQuestions = AnyQuestions,
  Cibles = SeenCibles | undefined,
> = {
  readonly id: string;
  readonly questions: readonly Question<Questions, Cibles>[];
  readonly answerSwaps: readonly AnswerSwap[];
  readonly afterLock?: true;
};

export type QuestionnairePart<
  Questions extends AnyQuestions = AnyQuestions,
  Cibles = SeenCibles | undefined,
> = {
  readonly id: string;
  readonly title: string;
  readonly pages: readonly Page<Questions, Cibles>[];
};
