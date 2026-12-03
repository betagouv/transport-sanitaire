// Le référentiel, tel que la collecte le lit : en cache, pour ne pas le relire
// à chaque événement. Il garde le nom des établissements, et celui des services
// de chaque établissement déjà vu, sous leur id.
//
// Une copie de moins de dix minutes qui connaît l'id répond seule. Sinon, il
// relit le référentiel : un id créé à l'instant, même par un autre conteneur,
// n'est jamais refusé sur une copie périmée. Si le référentiel ne répond pas,
// la vieille copie répond pour un id qu'elle connaît ; pour un autre, la
// lecture échoue, et la collecte répond 503 : le navigateur réessaiera.

import type { Referentiel } from "../../shared/referentiel.port.ts";
import type {
  KnownRattachements,
  NotInTheReferentiel,
} from "./known-rattachements.port.ts";

/** L'horloge, en millisecondes : `Date.now`, sauf en test. */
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

// ---- implémentation ----

// Dix minutes : un id retiré du référentiel cesse d'être reconnu, et un nom
// corrigé d'être l'ancien, au plus tard après elles.
const MAX_AGE = 10 * 60 * 1000;

// Les noms d'une liste du référentiel, sous leur id, et l'instant où on l'a
// lue. Deux événements qui la relisent en même temps partagent la même lecture.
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
    if (copied !== undefined && this.#age() < MAX_AGE) return copied;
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
