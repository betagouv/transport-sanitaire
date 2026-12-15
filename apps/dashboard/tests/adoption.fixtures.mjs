import { construire } from "../server/journal/cohorte.mjs";
import { sourceDuCasChiffre } from "./cas-chiffre.fixtures.mjs";

export function cohorteDuCasChiffre(filters = {}) {
  return construire(
    sourceDuCasChiffre(),
    { from: "2026-11-18", to: "2026-11-18" },
    filters,
  );
}

export function parcoursFictif(id, etablissement, date) {
  const at = Date.parse(`${date}T10:00:00Z`);
  return {
    id,
    started: at,
    p1At: at,
    firstR2: null,
    firstR3: null,
    currentR2: null,
    currentR3: null,
    events: [
      {
        type: "simulation_started",
        establishment_id: etablissement,
        service_id: null,
        sequence: 1,
      },
    ],
  };
}

export function cohorteFictive(rows, period) {
  return { available: true, asOf: `${period.to}T23:00:00Z`, period, rows };
}
