import assert from "node:assert/strict";
import { test } from "node:test";
import { construire } from "../server/journal/cohorte.mjs";

const HEURE = 3600000;

function signesDeVie(debut, fin) {
  const signes = [];
  for (let heure = debut; heure <= fin; heure += HEURE) {
    const instant = new Date(heure).toISOString();
    signes.push({
      type: "alive",
      event_id: `vie-${instant}`,
      occurred_at: instant,
      received_at: instant,
    });
  }
  return signes;
}

function demarrage(instant) {
  return {
    type: "simulation_started",
    event_id: "demarrage",
    simulation_id: "simulation",
    sequence: 1,
    occurred_at: instant,
    received_at: instant,
    version: "10.2.3",
    model_version: "10.2.3",
    activity_origin: "user",
    is_test: false,
  };
}

test("n'exige pas l'heure en cours, que le journal n'a pas encore pu couvrir", () => {
  const events = [
    ...signesDeVie(
      Date.parse("2026-01-01T22:00:00Z"),
      Date.parse("2026-01-02T09:00:00Z"),
    ),
    demarrage("2026-01-02T08:00:00Z"),
  ];
  const cohorte = construire(
    { events, asOf: "2026-01-02T10:30:00Z" },
    { from: "2026-01-02", to: "2026-01-02" },
    {},
  );
  assert.equal(cohorte.available, true);
  assert.equal(cohorte.joursPartiels.size, 0);
});

test("rattache chaque heure au jour de Paris, y compris les journées de 23 et 25 heures", () => {
  for (const journee of ["2026-03-29", "2026-10-25"]) {
    const minuitUtc = Date.parse(`${journee}T00:00:00Z`);
    const events = [
      ...signesDeVie(minuitUtc - 2 * HEURE, minuitUtc + 22 * HEURE),
      demarrage(`${journee}T10:00:00Z`),
    ];
    const cohorte = construire(
      { events, asOf: `${journee}T23:59:00Z` },
      { from: journee, to: journee },
      {},
    );
    assert.equal(cohorte.available, true);
    assert.equal(cohorte.joursPartiels.size, 0);
  }
});
