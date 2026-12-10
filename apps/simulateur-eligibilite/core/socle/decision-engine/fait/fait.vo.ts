type Value = boolean | number | string;

export class Fait<Of extends Value = boolean> {
  readonly value: Of | undefined;
  readonly provenance: string;

  private constructor(value: Of | undefined, provenance: string) {
    this.value = value;
    this.provenance = provenance;
    Object.freeze(this);
  }

  static oui(provenance: string): Fait {
    return new Fait(true, provenance);
  }

  static non(provenance: string): Fait {
    return new Fait(false, provenance);
  }

  static inconnu<Of extends Value = boolean>(provenance: string): Fait<Of> {
    return new Fait<Of>(undefined, provenance);
  }

  static valant<Of extends number | string>(
    value: Of,
    provenance: string,
  ): Fait<Of> {
    return new Fait(value, provenance);
  }

  isOui(this: Fait): boolean {
    return this.value === true;
  }

  isNon(this: Fait): boolean {
    return this.value === false;
  }

  isInconnu(): boolean {
    return this.value === undefined;
  }

  avecProvenance(provenance: string): Fait<Of> {
    return new Fait(this.value, provenance);
  }

  equals(other: Fait<Value>): boolean {
    return this.value === other.value && this.provenance === other.provenance;
  }
}
