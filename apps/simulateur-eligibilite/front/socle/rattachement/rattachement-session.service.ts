import type { RattachementDuReferentiel } from "../../../shared/rattachement-du-referentiel.vo";

export class RattachementSessionService {
  static #courant: RattachementDuReferentiel | null = null;

  static ranger(rattachement: RattachementDuReferentiel | null): void {
    RattachementSessionService.#courant = rattachement;
  }

  static enSession(): RattachementDuReferentiel | null {
    return RattachementSessionService.#courant;
  }
}
