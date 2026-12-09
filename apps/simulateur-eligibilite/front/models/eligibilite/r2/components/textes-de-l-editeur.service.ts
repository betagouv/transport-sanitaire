import { R2 } from "../../../../../core/models/eligibilite/r2/r2.service";
import type { Chargement } from "./textes-de-l-editeur.types";

export class TextesDeLEditeur {
  static #attente: Promise<Chargement> | undefined;

  static memePromessePourTouteLaSessionSansJamaisRejeter(): Promise<Chargement> {
    TextesDeLEditeur.#attente ??= R2.catalogue().then(
      (catalogue) => ({ catalogue }),
      () => {
        TextesDeLEditeur.#attente = undefined;
        return { echec: true } as const;
      },
    );
    return TextesDeLEditeur.#attente;
  }
}
