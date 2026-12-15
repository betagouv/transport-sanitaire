import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import express from "express";
import { Diffusions } from "../server/journal/diffusions.mjs";
import { restitutionRoutes } from "../server/journal/restitution.routes.mjs";

function demarrage(id, etablissement, service) {
  const at = "2026-11-18T10:00:00Z";
  const commun = {
    simulation_id: id,
    version: "10.2.3",
    model_version: "10.2.3",
    activity_origin: "user",
    occurred_at: at,
    received_at: at,
  };
  return [
    {
      ...commun,
      event_id: `${id}-1`,
      sequence: 1,
      type: "simulation_started",
      establishment_id: etablissement,
      ...(service && { service_id: service }),
    },
    {
      ...commun,
      event_id: `${id}-2`,
      sequence: 2,
      type: "phase_entered",
      screen: "P1",
    },
  ];
}

function signesDeVie() {
  const debut = Date.parse("2026-11-17T22:00:00Z");
  return Array.from({ length: 15 }, (_, heure) => {
    const at = new Date(debut + heure * 3600000).toISOString();
    return { type: "alive", occurred_at: at, received_at: at };
  });
}

function journalCouvert(...parcours) {
  return {
    events: [...signesDeVie(), ...parcours.flat()],
    asOf: "2026-11-18T12:00:00Z",
  };
}

async function servirLaRestitution(t, source, diffusions, absence = null) {
  const app = express();
  app.use(express.json());
  app.use((_req, res, next) => {
    res.locals.compte = { id: "lecteur" };
    next();
  });
  app.use(
    "/api",
    restitutionRoutes({ lire: async () => source }, null, {
      lire: async () => ({ diffusions, absence }),
    }),
  );
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((resolve) => server.close(resolve)));
  return async (path, body) => {
    const response = await fetch(
      `http://127.0.0.1:${server.address().port}/api${path}`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      },
    );
    return response.json();
  };
}

test("la route restreint la base d’adoption à l’établissement filtré", async (t) => {
  const source = {
    events: [
      ...demarrage("a-1", "hopital-a"),
      ...demarrage("b-1", "hopital-b"),
    ],
    asOf: "2026-11-18T12:00:00Z",
  };
  const diffusions = new Diffusions(
    ["hopital-a", "hopital-b", "hopital-c"].map((establishment_id) => ({
      establishment_id,
      date: "2026-11-18",
    })),
  );
  const post = await servirLaRestitution(t, source, diffusions);
  const { snapshot_id } = await post("/snapshots", {
    page: "establishments",
    period: { from: "2026-11-18", to: "2026-11-18", timezone: "Europe/Paris" },
    filters: {
      establishment_ids: ["hopital-a"],
      service_ids: [],
      version_ids: [],
    },
  });
  const { data } = await post("/query", { snapshot_id, block_id: "A01" });
  const metric = (key) => data.metrics.find((m) => m.key === key).cell.value;
  assert.equal(metric("count"), 1);
  assert.equal(metric("denominator"), 1);
  assert.equal(metric("rate"), 100);
});

function troisDeployes() {
  return new Diffusions(
    ["hopital-a", "hopital-b", "hopital-c"].map((establishment_id) => ({
      establishment_id,
      date: "2026-11-18",
    })),
  );
}

async function figerLe18(post, filters) {
  const { snapshot_id } = await post("/snapshots", {
    page: "establishments",
    period: { from: "2026-11-18", to: "2026-11-18", timezone: "Europe/Paris" },
    filters: {
      establishment_ids: [],
      service_ids: [],
      version_ids: [],
      ...filters,
    },
  });
  return snapshot_id;
}

test("la route restreint la base d’adoption aux établissements des services filtrés", async (t) => {
  const source = {
    events: [
      ...demarrage("a-1", "hopital-a", "urgences-a"),
      ...demarrage("b-1", "hopital-b", "urgences-b"),
    ],
    asOf: "2026-11-18T12:00:00Z",
  };
  const post = await servirLaRestitution(t, source, troisDeployes());
  const base = async (service_ids) => {
    const snapshot_id = await figerLe18(post, { service_ids });
    const { data } = await post("/query", { snapshot_id, block_id: "A01" });
    return data.metrics.find((m) => m.key === "denominator").cell.value;
  };
  assert.equal(await base(["urgences-a"]), 1);
  assert.equal(await base(["urgences-a", "urgences-b"]), 2);
});

test("un service demandé mais jamais observé vide la base d’adoption", async (t) => {
  const source = journalCouvert(
    demarrage("a-1", "hopital-a", "urgences-a"),
    demarrage("b-1", "hopital-b", "urgences-b"),
  );
  const post = await servirLaRestitution(t, source, troisDeployes());
  const adoption = async (filters) => {
    const snapshot_id = await figerLe18(post, filters);
    const { data } = await post("/query", { snapshot_id, block_id: "A01" });
    const cellule = (key) => data.metrics.find((m) => m.key === key).cell;
    return [cellule("denominator").value, cellule("rate").status];
  };
  assert.deepEqual(await adoption({ service_ids: ["inconnu"] }), [
    0,
    "not_calculable",
  ]);
  assert.deepEqual(await adoption({ service_keys: ["illisible"] }), [
    0,
    "not_calculable",
  ]);
});

test("les tableaux d’établissements ne disent le référentiel daté indisponible que sans la liste", async (t) => {
  const source = journalCouvert(demarrage("a-1", "hopital-a", "urgences-a"));
  const qualites = async (diffusions, absence) => {
    const post = await servirLaRestitution(t, source, diffusions, absence);
    const snapshot_id = await figerLe18(post, {});
    return Promise.all(
      ["A08", "A09", "A11", "A16"].map(async (block_id) => {
        const { meta } = await post("/query", { snapshot_id, block_id });
        return meta.quality;
      }),
    );
  };
  for (const quality of await qualites(troisDeployes(), null))
    assert.deepEqual(quality, { status: "complete", warnings: [] });
  for (const quality of await qualites(
    null,
    "La liste des diffusions ne se lit pas.",
  )) {
    assert.equal(quality.status, "partial");
    assert.match(quality.warnings.join(" "), /référentiel daté/);
  }
});
