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

function parcoursRattache(id, rattachement) {
  return {
    ...demarrage("2026-01-02T08:00:00Z"),
    event_id: `${id}-1`,
    simulation_id: id,
    ...rattachement,
  };
}

test("un filtre de service ne reprend aucune simulation sans service identifié", () => {
  const events = [
    parcoursRattache("identifiee", {
      establishment_id: "hopital",
      service_id: "service-x",
    }),
    parcoursRattache("sans-service", { establishment_id: "hopital" }),
    parcoursRattache("sans-rattachement", {}),
  ];
  const simulations = (filters) =>
    construire(
      { events, asOf: "2026-01-03T00:00:00Z" },
      { from: "2026-01-02", to: "2026-01-02" },
      filters,
    ).rows.map((r) => r.id);
  assert.deepEqual(simulations({}).toSorted(), [
    "identifiee",
    "sans-rattachement",
    "sans-service",
  ]);
  assert.deepEqual(
    simulations({ service_keys: [JSON.stringify(["hopital", "service-x"])] }),
    ["identifiee"],
  );
  assert.deepEqual(simulations({ service_ids: ["service-x"] }), ["identifiee"]);
});

test("qualifie et filtre la version candidate 10.2.4-rc.1", () => {
  const rc = {
    ...demarrage("2026-01-02T08:00:00Z"),
    event_id: "rc-1",
    simulation_id: "rc",
    model_version: "10.2.4-rc.1",
  };
  const stable = {
    ...demarrage("2026-01-02T08:00:00Z"),
    event_id: "stable-1",
    simulation_id: "stable",
  };
  const events = [rc, stable];
  const periode = { from: "2026-01-02", to: "2026-01-02" };
  const sansFiltre = construire(
    { events, asOf: "2026-01-03T00:00:00Z" },
    periode,
    {},
  );
  assert.equal(sansFiltre.available, true);
  assert.deepEqual(sansFiltre.rows.map((r) => r.id).sort(), ["rc", "stable"]);
  const filtree = construire(
    { events, asOf: "2026-01-03T00:00:00Z" },
    periode,
    { version_ids: ["10.2.4-rc.1"] },
  );
  assert.deepEqual(
    filtree.rows.map((r) => r.id),
    ["rc"],
  );
});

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
