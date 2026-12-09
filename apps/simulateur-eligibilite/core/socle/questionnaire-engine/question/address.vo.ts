import type { Unanswered } from "./question.types.ts";

export type AddressData = {
  readonly placeName?: string;
  readonly street: string;
  readonly complement?: string;
  readonly postalCode?: string;
  readonly city: string;
  readonly country?: string;
};

export type AddressFieldName = keyof AddressData;

type NotAnAddress = undefined;

type NotTyped = undefined;

export class Address {
  static of(answer: unknown): Address | NotAnAddress {
    const isData =
      typeof answer === "object" && answer !== null && !Array.isArray(answer);
    return isData ? new Address(answer as AddressData) : undefined;
  }

  static empty(): Address {
    return new Address(EMPTY);
  }

  readonly #data: AddressData;

  private constructor(data: AddressData) {
    this.#data = data;
    Object.freeze(this);
  }

  field(name: AddressFieldName): string | NotTyped {
    return this.#data[name];
  }

  withField(name: AddressFieldName, text: string): Address | Unanswered {
    const typed = { ...EMPTY, ...this.#data, [name]: text };
    const filled = Object.values(typed).some((value) => value !== "");
    return filled ? new Address(typed) : undefined;
  }

  toJSON(): AddressData {
    return this.#data;
  }
}

const EMPTY: AddressData = { street: "", city: "" };
