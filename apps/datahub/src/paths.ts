import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export class Paths {
  static readonly #root = join(dirname(fileURLToPath(import.meta.url)), "..");

  static readonly REF = join(Paths.#root, "ref");
  static readonly REF_GHT = join(Paths.REF, "ght");
  static readonly BUILD = join(Paths.#root, "build");

  static readonly EXTRACT = join(Paths.BUILD, "extract");
  static readonly EXTRACT_TRAJETS = join(Paths.EXTRACT, "trajets");
  static readonly STAGING = join(Paths.BUILD, "staging");
  static readonly RECONCILE = join(Paths.BUILD, "reconcile");

  static #cible = "";

  static viserCible(cible: string): void {
    Paths.#cible = cible;
  }

  static get MARTS(): string {
    return Paths.#cible
      ? join(Paths.BUILD, "cibles", Paths.#cible, "marts")
      : join(Paths.BUILD, "marts");
  }
}
