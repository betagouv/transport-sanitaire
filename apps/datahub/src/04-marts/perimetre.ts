import type { TrajetReconcilieRow } from "../contrats.ts";
import type { MappingEntry } from "../types.ts";

export function restriction(
  mapping: MappingEntry[],
  cible: string,
): Set<string> | undefined {
  if (!cible) return undefined;
  const plateformes = mapping.filter((e) => e.role === "plateforme");
  const sources = plateformes.filter((e) => e.cibles.includes(cible));
  if (sources.length === 0)
    throw new Error(
      `Aucune plateforme de mapping.json ne déclare la cible « ${cible} ». ` +
        `Ajoutez-la au champ "cibles" des plateformes qu'elle doit contenir.`,
    );
  if (sources.length === plateformes.length) return undefined;
  return new Set(sources.map((e) => e.label));
}

export function restreindre(
  trajets: TrajetReconcilieRow[],
  sources: Set<string>,
): TrajetReconcilieRow[] {
  return trajets.filter(
    (t) => t.role !== "plateforme" || sources.has(t.source),
  );
}
