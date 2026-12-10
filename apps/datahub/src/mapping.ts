import { readFileSync } from "node:fs";
import { dirname, isAbsolute, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { MappingEntry, Role } from "./types.ts";

export class Mapping {
  static load(): MappingEntry[] {
    const raw = Mapping.#read();
    if (!Array.isArray(raw))
      throw new Error("mapping.json doit être un tableau d'entrées.");
    const labels = new Set<string>();
    return raw.map((item, i) => Mapping.#toEntry(item, i, labels));
  }

  static #read(): unknown {
    const path = join(Mapping.#appRoot(), "mapping.json");
    try {
      return JSON.parse(readFileSync(path, "utf8"));
    } catch (err) {
      throw new Error(
        `Impossible de lire ${path}. Copiez mapping.example.json en mapping.json et ` +
          `renseignez vos fichiers. Détail : ${(err as Error).message}`,
      );
    }
  }

  static #toEntry(item: unknown, i: number, labels: Set<string>): MappingEntry {
    const e = item as Partial<MappingEntry>;
    Mapping.#validate(e, i, labels);
    return {
      role: e.role!,
      format: e.format!,
      location: Mapping.#resolve(e.location!),
      label: e.label!,
      plateforme: Mapping.#plateforme(e),
      cibles: Mapping.#cibles(e, i),
      options: e.options ?? {},
    };
  }

  static #validate(
    e: Partial<MappingEntry>,
    i: number,
    labels: Set<string>,
  ): void {
    if (!e.role || !ROLES.includes(e.role))
      throw new Error(
        `mapping.json[${i}].role invalide (attendu : ${ROLES.join(" | ")}).`,
      );
    if (!e.format) throw new Error(`mapping.json[${i}].format manquant.`);
    if (!e.location) throw new Error(`mapping.json[${i}].location manquant.`);
    if (!e.label) throw new Error(`mapping.json[${i}].label manquant.`);
    if (labels.has(e.label))
      throw new Error(`mapping.json : label en double « ${e.label} ».`);
    labels.add(e.label);
  }

  static #plateforme(e: Partial<MappingEntry>): string {
    if (e.role !== "plateforme") return "";
    return e.plateforme?.trim() || e.label!;
  }

  static #cibles(e: Partial<MappingEntry>, i: number): string[] {
    const cibles: unknown = e.cibles ?? [];
    const valides =
      Array.isArray(cibles) && cibles.every((c) => typeof c === "string" && c);
    if (!valides || (e.role !== "plateforme" && cibles.length > 0))
      throw new Error(
        `mapping.json[${i}].cibles invalide (attendu : une liste de noms, sur une plateforme).`,
      );
    return cibles;
  }

  static #resolve(location: string): string {
    return isAbsolute(location) ? location : join(Mapping.#appRoot(), location);
  }

  static #appRoot(): string {
    return join(dirname(fileURLToPath(import.meta.url)), "..");
  }
}

const ROLES: readonly Role[] = [
  "plateforme",
  "referentiel-national",
  "referentiel-ght",
];
