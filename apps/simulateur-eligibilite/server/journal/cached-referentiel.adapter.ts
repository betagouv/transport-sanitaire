import type { Referentiel } from "../../shared/referentiel.port.ts";
import type {
  KnownRattachements,
  NotInTheReferentiel,
} from "./known-rattachements.port.ts";

export type Clock = { now: () => number };

export class CachedReferentiel implements KnownRattachements {
  readonly #referentiel: Referentiel;
  readonly #clock: Clock;
  readonly #establishments: CachedNames;
  readonly #services = new Map<string, CachedNames>();

  constructor(referentiel: Referentiel, clock: Clock = { now: Date.now }) {
    this.#referentiel = referentiel;
    this.#clock = clock;
    this.#establishments = new CachedNames(
      async () => namesOf(await referentiel.listerEtablissements()),
      clock,
    );
  }

  establishmentName(
    establishmentId: string,
  ): Promise<string | NotInTheReferentiel> {
    return this.#establishments.of(establishmentId);
  }

  serviceName(
    establishmentId: string,
    serviceId: string,
  ): Promise<string | NotInTheReferentiel> {
    return this.#servicesOf(establishmentId).of(serviceId);
  }

  #servicesOf(establishmentId: string): CachedNames {
    let services = this.#services.get(establishmentId);
    if (!services) {
      services = new CachedNames(
        async () =>
          namesOf(await this.#referentiel.listerServices(establishmentId)),
        this.#clock,
      );
      this.#services.set(establishmentId, services);
    }
    return services;
  }
}

const DUREE_DE_VALIDITE_D_UN_NOM_EN_MS = 10 * 60 * 1000;

class CachedNames {
  readonly #read: () => Promise<Map<string, string>>;
  readonly #clock: Clock;
  #names: Map<string, string> | undefined;
  #readAt = 0;
  #reading: Promise<Map<string, string>> | undefined;

  constructor(read: () => Promise<Map<string, string>>, clock: Clock) {
    this.#read = read;
    this.#clock = clock;
  }

  async of(id: string): Promise<string | NotInTheReferentiel> {
    const copied = this.#names?.get(id);
    if (
      copied !== undefined &&
      this.#age() < DUREE_DE_VALIDITE_D_UN_NOM_EN_MS
    ) {
      return copied;
    }
    try {
      return (await this.#reread()).get(id);
    } catch (error) {
      if (copied !== undefined) return copied;
      throw error;
    }
  }

  #age(): number {
    return this.#clock.now() - this.#readAt;
  }

  #reread(): Promise<Map<string, string>> {
    this.#reading ??= this.#read()
      .then((names) => {
        this.#names = names;
        this.#readAt = this.#clock.now();
        return names;
      })
      .finally(() => {
        this.#reading = undefined;
      });
    return this.#reading;
  }
}

function namesOf(list: { id: string; libelle: string }[]): Map<string, string> {
  return new Map(list.map(({ id, libelle }) => [id, libelle]));
}
