import type { Consent, ConsentSource } from "./consent.port";

export type CmsConsentOptions = {
  parent?: Window;
  delaiMs?: number;
};

export class CmsConsent implements ConsentSource {
  readonly #parent: Window;
  readonly #delaiMs: number;
  readonly #listeners: ((choice: Consent) => void)[] = [];
  #choice: Consent | undefined;
  #asked = false;

  constructor({
    parent = window.parent,
    delaiMs = DELAI_MS,
  }: CmsConsentOptions = {}) {
    this.#parent = parent;
    this.#delaiMs = delaiMs;
  }

  follow(onChoice: (choice: Consent) => void): void {
    this.#listeners.push(onChoice);
    if (this.#choice) onChoice(this.#choice);
    if (!this.#asked) this.#ask();
  }

  #ask() {
    this.#asked = true;
    if (this.#parent === window) return this.#choose("suivi");
    window.addEventListener("message", (e) => {
      const choice = e.source === this.#parent ? lireChoix(e.data) : null;
      if (choice) this.#choose(choice);
    });
    this.#parent.postMessage({ type: DEMANDE }, "*");
    setTimeout(() => {
      if (!this.#choice) this.#choose("suivi");
    }, this.#delaiMs);
  }

  #choose(choice: Consent) {
    this.#choice = choice;
    for (const listener of this.#listeners) listener(choice);
  }
}

const DEMANDE = "statistiques-simulateur:demande";
const CHOIX = "statistiques-simulateur:choix";

const DELAI_MS = 1000;

function lireChoix(data: unknown): Consent | null {
  if (typeof data !== "object" || data === null) return null;
  const message = data as { type?: unknown; suivi?: unknown };
  if (message.type !== CHOIX || typeof message.suivi !== "boolean") return null;
  return message.suivi ? "suivi" : "refus";
}
