import { createHash, timingSafeEqual } from "node:crypto";

type EnTeteAbsente = undefined;

type AucunJetonPorte = undefined;

export class JetonDeLecture {
  readonly #empreinte: Buffer;

  constructor(jeton: string) {
    this.#empreinte = empreinteDe(jeton);
  }

  autorise(enTete: string | EnTeteAbsente): boolean {
    return timingSafeEqual(
      empreinteDe(porteurDe(enTete) ?? ""),
      this.#empreinte,
    );
  }
}

function porteurDe(enTete: string | EnTeteAbsente): string | AucunJetonPorte {
  const [scheme, jeton] = (enTete ?? "").split(" ");
  return scheme === "Bearer" ? jeton : undefined;
}

function empreinteDe(jeton: string): Buffer {
  return createHash("sha256").update(jeton).digest();
}
