import type { AddressData } from "../address.vo.ts";
import { AskedAddress } from "../asked/address.vo.ts";
import type { AskedCommonData } from "../asked/common.vo.ts";
import type { QuestionContext } from "../asked/context.vo.ts";
import {
  AskedCheckbox,
  AskedDate,
  AskedNumber,
  AskedText,
  type IsoDate,
} from "../asked/inputs.vo.ts";
import type { AnyQuestions } from "../question.types.ts";
import { DeclaredQuestion } from "./question.vo.ts";
import type { CommonSettings } from "./settings.types.ts";

export class DeclaredNumber<
  Questions extends AnyQuestions,
  Cibles,
  Faits,
  Id extends string = string,
> extends DeclaredQuestion<Questions, Cibles, Faits, NumberOwn, Id, number> {
  readonly kind = "number";

  integer(): this {
    return this.withOwn({ integer: true });
  }

  min(min: number): this {
    return this.withOwn({ min });
  }

  max(max: number): this {
    return this.withOwn({ max });
  }

  unit(unit: string): this {
    return this.withOwn({ unit });
  }

  protected override askedWith(common: AskedCommonData) {
    return new AskedNumber({ ...common, kind: this.kind, ...this.own });
  }

  protected override rebuilt(
    settings: CommonSettings<Questions, Cibles, Faits>,
    own: NumberOwn,
  ) {
    return new DeclaredNumber(settings, own) as this;
  }
}

export class DeclaredText<
  Questions extends AnyQuestions,
  Cibles,
  Faits,
  Id extends string = string,
> extends DeclaredQuestion<Questions, Cibles, Faits, TextOwn, Id, string> {
  get kind(): TextOwn["kind"] {
    return this.own.kind;
  }

  whenMissing(missingMessage: string): this {
    return this.withOwn({ missingMessage });
  }

  protected override askedWith(common: AskedCommonData) {
    return new AskedText({ ...common, ...this.own });
  }

  protected override rebuilt(
    settings: CommonSettings<Questions, Cibles, Faits>,
    own: TextOwn,
  ) {
    return new DeclaredText(settings, own) as this;
  }
}

export class DeclaredDate<
  Questions extends AnyQuestions,
  Cibles,
  Faits,
  Id extends string = string,
> extends DeclaredQuestion<
  Questions,
  Cibles,
  Faits,
  DateOwn<Questions, Cibles, Faits>,
  Id,
  string
> {
  get kind(): DateOwn<Questions, Cibles, Faits>["kind"] {
    return this.own.kind;
  }

  min(min: IsoDate): this {
    return this.withOwn({ min });
  }

  max(max: IsoDate): this {
    return this.withOwn({ max });
  }

  boundsFrom(
    bounds: (context: QuestionContext<Questions, Cibles, Faits>) => DateBounds,
  ): this {
    return this.withOwn({ boundsFrom: bounds });
  }

  protected override askedWith(
    common: AskedCommonData,
    context: QuestionContext<Questions, Cibles, Faits>,
  ) {
    const { min, max, boundsFrom } = this.own;
    const bounds = { min, max, ...boundsFrom?.(context) };
    return new AskedDate({ ...common, kind: this.kind, ...bounds });
  }

  protected override rebuilt(
    settings: CommonSettings<Questions, Cibles, Faits>,
    own: DateOwn<Questions, Cibles, Faits>,
  ) {
    return new DeclaredDate(settings, own) as this;
  }
}

export class DeclaredCheckbox<
  Questions extends AnyQuestions,
  Cibles,
  Faits,
  Id extends string = string,
> extends DeclaredQuestion<Questions, Cibles, Faits, CheckboxOwn, Id, boolean> {
  readonly kind = "checkbox";

  protected override askedWith(common: AskedCommonData) {
    return new AskedCheckbox({ ...common, kind: this.kind, box: this.own.box });
  }

  protected override rebuilt(
    settings: CommonSettings<Questions, Cibles, Faits>,
    own: CheckboxOwn,
  ) {
    return new DeclaredCheckbox(settings, own) as this;
  }
}

export class DeclaredAddress<
  Questions extends AnyQuestions,
  Cibles,
  Faits,
  Id extends string = string,
> extends DeclaredQuestion<
  Questions,
  Cibles,
  Faits,
  AddressOwn<Questions, Cibles, Faits>,
  Id,
  AddressData
> {
  readonly kind = "address";

  withPlaceName(): this {
    return this.withOwn({ withPlaceName: true });
  }

  abroad(): this {
    return this.abroadIf(() => true);
  }

  abroadIf(
    condition: (context: QuestionContext<Questions, Cibles, Faits>) => boolean,
  ): this {
    return this.withOwn({ abroadIf: condition });
  }

  protected override askedWith(
    common: AskedCommonData,
    context: QuestionContext<Questions, Cibles, Faits>,
  ) {
    const { withPlaceName, abroadIf } = this.own;
    return new AskedAddress({
      ...common,
      kind: this.kind,
      withPlaceName,
      abroad: abroadIf?.(context) ?? false,
    });
  }

  protected override rebuilt(
    settings: CommonSettings<Questions, Cibles, Faits>,
    own: AddressOwn<Questions, Cibles, Faits>,
  ) {
    return new DeclaredAddress(settings, own) as this;
  }
}

export type NumberOwn = {
  readonly min?: number;
  readonly max?: number;
  readonly integer?: boolean;
  readonly unit?: string;
};

export type TextOwn = {
  readonly kind: "text" | "long text";
  readonly missingMessage?: string;
};

export type DateOwn<
  Questions extends AnyQuestions,
  Cibles,
  Faits,
> = DateBounds & {
  readonly kind: "date" | "datetime";
  boundsFrom?(context: QuestionContext<Questions, Cibles, Faits>): DateBounds;
};

export type CheckboxOwn = { readonly box?: string };

export type AddressOwn<Questions extends AnyQuestions, Cibles, Faits> = {
  readonly withPlaceName?: boolean;
  abroadIf?(context: QuestionContext<Questions, Cibles, Faits>): boolean;
};

type DateBounds = { readonly min?: IsoDate; readonly max?: IsoDate };
