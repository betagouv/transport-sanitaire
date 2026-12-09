import {
  Address,
  type AddressData,
  type AddressFieldName,
} from "../address.vo.ts";
import type { Answer, Unanswered } from "../question.types.ts";
import {
  type AnswerProblem,
  MISSING,
  type NoError,
} from "./answer-problem.vo.ts";
import { AskedCommon, type AskedCommonData } from "./common.vo.ts";

export type AskedAddressData = AskedCommonData & {
  readonly kind: "address";
  readonly withPlaceName?: boolean;
  readonly abroad?: boolean;
};

export type AskedField = {
  readonly name: AddressFieldName;
  readonly optional?: boolean;
};

type AddressProblems = Readonly<
  Partial<Record<AddressFieldName, AnswerProblem>>
>;

export class AskedAddress extends AskedCommon {
  readonly kind = "address";
  readonly withPlaceName: boolean;
  readonly abroad: boolean;

  constructor(data: AskedAddressData) {
    super(data);
    this.withPlaceName = data.withPlaceName ?? false;
    this.abroad = data.abroad ?? false;
  }

  fields(): readonly AskedField[] {
    return [
      ...(this.withPlaceName ? [PLACE_NAME] : []),
      STREET,
      COMPLEMENT,
      this.abroad ? POSTAL_CODE_ABROAD : POSTAL_CODE,
      CITY,
      ...(this.abroad ? [COUNTRY] : []),
    ];
  }

  fieldProblems(address: Address): AddressProblems {
    const problems = this.fields().flatMap((field) => {
      const problem = this.#problemOf(field, address.field(field.name) ?? "");
      return problem === undefined ? [] : [[field.name, problem] as const];
    });
    return Object.fromEntries(problems);
  }

  override kept(answer: Answer | Unanswered): AddressData | Unanswered {
    const address = Address.of(answer);
    if (!address) return undefined;
    const read = this.fields().map((field) => ({
      ...field,
      text: address.field(field.name)?.trim() ?? "",
    }));
    if (read.every(({ text }) => text === "")) return undefined;
    const kept = read.filter(({ text, optional }) => text !== "" || !optional);
    const fields = Object.fromEntries(kept.map((f) => [f.name, f.text]));
    return { ...Address.empty().toJSON(), ...fields };
  }

  override isFilledBy(answer: Answer | Unanswered): boolean {
    const kept = Address.of(this.kept(answer));
    if (!super.isFilledBy(answer)) return false;
    return !kept || this.#isComplete(kept);
  }

  protected override formatProblemOf(answer: Answer): AnswerProblem | NoError {
    const address = Address.of(answer);
    if (!address) return MISSING;
    return Object.values(this.fieldProblems(address))[0];
  }

  #isComplete(address: Address): boolean {
    const missing = this.fields().some(
      ({ name, optional }) => !optional && !address.field(name)?.trim(),
    );
    return !missing && Object.keys(this.fieldProblems(address)).length === 0;
  }

  #problemOf(field: AskedField, typed: string): AnswerProblem | NoError {
    if (typed === "") return undefined;
    const text = typed.trim();
    if (text === "") return field.optional ? undefined : { kind: "missing" };
    if (field.name === "postalCode" && !this.abroad && !/^\d{5}$/.test(text))
      return { kind: "invalid postal code" };
    return undefined;
  }
}

const PLACE_NAME: AskedField = { name: "placeName" };
const STREET: AskedField = { name: "street" };
const COMPLEMENT: AskedField = { name: "complement", optional: true };
const POSTAL_CODE: AskedField = { name: "postalCode" };
const POSTAL_CODE_ABROAD: AskedField = { name: "postalCode", optional: true };
const CITY: AskedField = { name: "city" };
const COUNTRY: AskedField = { name: "country" };
