import { GuardReadingService } from "../../conditions/guard-reading.service.ts";
import type { Condition, Reading, Text } from "../../conditions/reading.vo.ts";
import { Reads } from "../../conditions/reads.vo.ts";
import { QuestionnaireDeclarationError } from "../../questionnaire-declaration.error.ts";
import type {
  AskedCommonData,
  Revisit,
  ShownUnder,
} from "../asked/common.vo.ts";
import type { QuestionContext, SeenAnswers } from "../asked/context.vo.ts";
import type { AskedQuestion } from "../asked/question.vo.ts";
import { Dependency, type DependsOn } from "../dependency.vo.ts";
import type {
  Answer,
  AnswerOfRef,
  AnyQuestions,
  NotAsked,
  QuestionRef,
  Reminder,
} from "../question.types.ts";
import { QuestionId } from "../question-id.vo.ts";
import { Anchors, type UnderArgs } from "./anchors.vo.ts";
import type { CommonSettings, NothingComputed } from "./settings.types.ts";

export abstract class DeclaredQuestion<
  Questions extends AnyQuestions,
  Cibles,
  Faits,
  Own extends object,
  Id extends string = string,
  Given extends Answer = Answer,
> {
  abstract readonly kind: AskedQuestion["kind"];
  declare readonly "~answer": Given;
  protected readonly settings: CommonSettings<Questions, Cibles, Faits>;
  protected readonly own: Own;

  constructor(settings: CommonSettings<Questions, Cibles, Faits>, own: Own) {
    this.settings = settings;
    this.own = own;
  }

  get id(): Id {
    return this.settings.id as Id;
  }

  appliesWhen(condition: Condition): this {
    return this.withSettings({
      conditions: [...this.settings.conditions, condition],
    });
  }

  mattersWhile(condition: Condition): this {
    return this.withSettings({
      conditions: [...this.settings.conditions, condition],
    });
  }

  labelFrom(
    label: (context: QuestionContext<Questions, Cibles, Faits>) => string,
  ): this {
    return this.withSettings({ labelFrom: label });
  }

  hint(hint: string): this {
    return this.withSettings({ hint });
  }

  hintFrom(
    hint: (context: QuestionContext<Questions, Cibles, Faits>) => string,
  ): this {
    return this.withSettings({ hintFrom: hint });
  }

  reminder(reminder: Reminder): this {
    return this.withSettings({ reminder });
  }

  reminderFrom(
    reminder: (
      context: QuestionContext<Questions, Cibles, Faits>,
    ) => Reminder | NothingComputed,
  ): this {
    return this.withSettings({ reminderFrom: reminder });
  }

  optional(): this {
    return this.withSettings({ optional: true });
  }

  withoutOptionalMention(): this {
    return this.withSettings({ withoutOptionalMention: true });
  }

  requiredWhen(condition: Condition): this {
    return this.withSettings({ optional: true, requiredWhen: condition });
  }

  shownUnder<Ref extends QuestionRef<Questions>>(
    question: Ref,
    ...where: UnderArgs<AnswerOfRef<Questions, Ref>>
  ): this {
    const under = this.settings.under ?? Anchors.none();
    const id = QuestionId.of(question).value;
    return this.withSettings({ under: under.with(id, where) });
  }

  get places(): Anchors["places"] {
    return this.settings.under?.places ?? [];
  }

  dropsItsAnchorWhenUnanswered(): this {
    placeUnderACase(this.id, this.places, "retirer de case");
    return this.withSettings({ dropsItsAnchorWhenUnanswered: true });
  }

  trackedAsItsAnchor(): this {
    placeUnderACase(this.id, this.places, "suivre sa parente");
    return this.withSettings({ trackedAsItsAnchor: true });
  }

  alwaysAsked(): this {
    return this.withSettings({ alwaysAsked: true });
  }

  get isAlwaysAsked(): boolean {
    return this.settings.alwaysAsked === true;
  }

  offersOnlyWhatMatters(): this {
    return this.withSettings({ offersOnlyWhatMatters: true });
  }

  get filtersOptions(): boolean {
    return this.settings.offersOnlyWhatMatters === true;
  }

  unlessAskedBefore(): this {
    return this.withSettings({ laterPlace: true });
  }

  get isLaterPlace(): boolean {
    return this.settings.laterPlace === true;
  }

  inconsistentWhen(
    condition: Condition,
    message: Text,
    { revisit }: { revisit?: Reading<readonly Revisit[]> } = {},
  ): this {
    const { inconsistencies } = this.settings;
    return this.withSettings({
      inconsistencies: inconsistencies.with({ condition, message, revisit }),
    });
  }

  dependsOn(...questions: DependsOn<Questions>[]): this {
    return this.withSettings({
      dependsOn: [
        ...this.settings.dependsOn,
        ...questions.map((q) => Dependency.of(q)),
      ],
    });
  }

  get dependencies(): readonly Dependency[] {
    return this.settings.dependsOn;
  }

  get guardReads(): Reads {
    return this.conditionReads.with(this.ownGuardReads());
  }

  get conditionReads(): Reads {
    return Reads.union(...this.settings.conditions.map(({ reads }) => reads));
  }

  get inconsistencyReads(): Reads | null {
    return this.settings.inconsistencies.reads;
  }

  get requirementReads(): Reads | null {
    return this.settings.requiredWhen?.reads ?? null;
  }

  protected ownGuardReads(): Reads {
    return Reads.none();
  }

  askedIn(
    seen: SeenAnswers<Questions, Cibles | undefined>,
    earlier: SeenAnswers<Questions, Cibles | undefined>,
  ): AskedQuestion | NotAsked {
    const { settings } = this;
    const guards = new GuardReadingService(settings);
    guards.checkReads(seen, earlier);
    const now = guards.contextOf(seen);
    if (!settings.conditions.every((guard) => guard.in(now))) return undefined;
    const common = this.#commonIn(now, guards.contextOf(earlier));
    return this.askedWith(common, now);
  }

  protected abstract askedWith(
    common: AskedCommonData,
    context: QuestionContext<Questions, Cibles, Faits>,
  ): AskedQuestion;

  protected abstract rebuilt(
    settings: CommonSettings<Questions, Cibles, Faits>,
    own: Own,
  ): this;

  protected withOwn(changes: Partial<Own>): this {
    return this.rebuilt(this.settings, { ...this.own, ...changes });
  }

  #commonIn(
    context: QuestionContext<Questions, Cibles, Faits>,
    earlier: QuestionContext<Questions, Cibles, Faits>,
  ): AskedCommonData {
    const { settings } = this;
    const { messages, revisits } = settings.inconsistencies.in(earlier);
    const under = settings.under?.in(context);
    return {
      id: settings.id,
      label: settings.labelFrom?.(context) ?? settings.label,
      hint: settings.hintFrom?.(context) ?? settings.hint,
      reminder: settings.reminderFrom?.(context) ?? settings.reminder,
      optional:
        settings.optional === true && !settings.requiredWhen?.in(earlier),
      showsOptionalMention: settings.withoutOptionalMention !== true,
      under,
      dropsItsAnchorWhenUnanswered:
        settings.dropsItsAnchorWhenUnanswered === true,
      trackedAs: settings.trackedAsItsAnchor
        ? placeUnderACase(settings.id, under, "suivre sa parente").question
        : settings.id,
      inconsistencies: messages,
      revisits,
    };
  }

  private withSettings(
    changes: Partial<CommonSettings<Questions, Cibles, Faits>>,
  ) {
    return this.rebuilt({ ...this.settings, ...changes }, this.own);
  }
}

function placeUnderACase(
  id: string,
  places: readonly ShownUnder[] | undefined,
  action: string,
): ShownUnder {
  const [place] = places ?? [];
  if (!place)
    throw new QuestionnaireDeclarationError(
      `${id} ne s'affiche sous aucune case : elle ne peut pas ${action}.`,
    );
  return place;
}
