import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { GhtRattachementRow } from "../../contrats.ts";
import type { Adapter, AdapterOutput, MappingEntry } from "../../types.ts";

export class AdapterGhtFhirDatagouv implements Adapter {
  readonly #location: string;

  constructor(location: string, _entry: MappingEntry) {
    this.#location = location;
  }

  execute(): AdapterOutput {
    const parJuridique = new Map<string, GhtRattachementRow>();
    for (const fichier of this.#bundles())
      this.#collectBundle(fichier, parJuridique);
    return { trajets: [], ght: [...parJuridique.values()] };
  }

  #bundles(): string[] {
    return readdirSync(this.#location)
      .filter((f) => f.endsWith(".json"))
      .sort()
      .map((f) => join(this.#location, f));
  }

  #collectBundle(
    fichier: string,
    parJuridique: Map<string, GhtRattachementRow>,
  ): void {
    const orgs = this.#organizations(fichier);
    const ght = orgs.find((o) => this.#identifiant(o, SUFFIXE_SYSTEME.ght));
    if (!ght) return;
    const code = this.#identifiant(ght, SUFFIXE_SYSTEME.ght)!;
    for (const org of orgs)
      this.#collectJuridique(org, code, ght.name ?? "", parJuridique);
  }

  #collectJuridique(
    org: Organization,
    ghtCode: string,
    ghtLibelle: string,
    parJuridique: Map<string, GhtRattachementRow>,
  ): void {
    const finess = this.#identifiant(org, SUFFIXE_SYSTEME.ej);
    if (!finess || !FINESS_VALIDE.test(finess) || parJuridique.has(finess))
      return;
    parJuridique.set(finess, {
      finess_juridique: finess,
      ght_code: ghtCode,
      ght_libelle: ghtLibelle,
      region: this.#region(ghtCode),
      raison_sociale: org.name ?? "",
    });
  }

  #organizations(fichier: string): Organization[] {
    const bundle = JSON.parse(readFileSync(fichier, "utf8")) as Bundle;
    return (bundle.entry ?? [])
      .map((e) => e.resource)
      .filter((r): r is Organization => r?.resourceType === "Organization");
  }

  #identifiant(org: Organization, suffixe: string): string | undefined {
    return org.identifier?.find((i) => i.system?.endsWith(suffixe))?.value;
  }

  #region(ghtCode: string): string {
    return ghtCode.replace(/^ght-/, "").split("-")[0] ?? "";
  }
}

const SUFFIXE_SYSTEME = { ght: ":ght", ej: ":ej" } as const;
const FINESS_VALIDE = /^(\d{2}|2[AB])\d{7}$/;

interface Bundle {
  entry?: { resource?: Resource }[];
}
interface Resource {
  resourceType?: string;
}
interface Organization extends Resource {
  name?: string;
  identifier?: { system?: string; value?: string }[];
}
