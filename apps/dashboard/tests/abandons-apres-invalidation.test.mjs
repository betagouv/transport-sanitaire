import assert from "node:assert/strict";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import express from "express";
import { restitutionRoutes } from "../server/journal/restitution.routes.mjs";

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

async function servirLaRestitution(t, source) {
  const app = express();
  app.use(express.json());
  app.use((_req, res, next) => {
    res.locals.compte = { id: "lecteur" };
    next();
  });
  app.use("/api", restitutionRoutes({ lire: async () => source }));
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

async function figerLe18(post, filters) {
  const { snapshot_id } = await post("/snapshots", {
    page: "product_paths",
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

test("P09 expose l’effectif filtré et la version de son calcul", async (t) => {
  const texte = await readFile(
    new URL("./temoins/parcours.ndjson", import.meta.url),
    "utf8",
  );
  const parcours = texte
    .trim()
    .split("\n")
    .map((ligne) => JSON.parse(ligne));
  const abandon = parcours.filter((e) => e.simulation_id === "invalidation");
  const observables = abandon.map((e) => ({
    ...e,
    is_test: false,
    model_version: e.version,
    received_at: e.occurred_at,
  }));
  const post = await servirLaRestitution(t, journalCouvert(observables));
  const snapshot_id = await figerLe18(post, {
    intention: "eligibility_document",
  });
  const { meta } = await post("/query", { snapshot_id, block_id: "P09" });
  assert.equal(meta.abandonDetails.afterResultInvalidation.value, 1);
  assert.equal(meta.abandonDetails.calculation.version, "abandon-details/1");
  const autre = await figerLe18(post, { intention: "eligibility" });
  const { meta: autreMeta } = await post("/query", {
    snapshot_id: autre,
    block_id: "P09",
  });
  assert.equal(autreMeta.abandonDetails.afterResultInvalidation.value, 0);
});

function evenement(commun, id, sequence, type, minute, champs = {}) {
  const occurred_at = `2026-11-18T10:${String(minute).padStart(2, "0")}:00Z`;
  return {
    ...commun,
    event_id: `${id}-${sequence}`,
    sequence,
    type,
    occurred_at,
    received_at: occurred_at,
    ...champs,
  };
}

function parcoursApresInvalidation(id, version, model_version = version) {
  const commun = {
    simulation_id: id,
    version,
    model_version,
    is_test: false,
    activity_origin: "user",
  };
  return [
    evenement(commun, id, 1, "simulation_started", 1),
    evenement(commun, id, 2, "intent_selected", 2, {
      intent: "eligibilite_et_prescription",
    }),
    evenement(commun, id, 3, "phase_entered", 3, { screen: "P1" }),
    evenement(commun, id, 4, "result_displayed", 4, {
      issue: "ISSUE_PMT",
      revision: "r1",
      can_complete: true,
      support: "S3138g",
      transport_composition: "not_applicable",
    }),
    evenement(commun, id, 5, "result_invalidated", 7, { revision: "r1" }),
    evenement(commun, id, 6, "simulation_closed", 8, {
      closure_reason: "explicit_end",
    }),
  ];
}

test("P09 rend l’effectif par version compatible et indisponible pour l’autre", async (t) => {
  const source = journalCouvert(
    parcoursApresInvalidation("v-10-2-2", "10.2.2"),
    parcoursApresInvalidation("v-10-2-3", "10.2.3"),
  );
  const post = await servirLaRestitution(t, source);
  const snapshot_id = await figerLe18(post, {
    intention: "eligibility_document",
  });
  const reponse = await post("/query", { snapshot_id, block_id: "P09" });
  assert.equal(reponse.meta.comparison.mode, "by_version");
  assert.equal(reponse.meta.abandonDetails, undefined);
  const parVersion = (version) =>
    reponse.version_payloads.find((v) => v.version_ids.includes(version));
  assert.equal(
    parVersion("10.2.3").abandonDetails.afterResultInvalidation.value,
    1,
  );
  assert.equal(
    parVersion("10.2.3").abandonDetails.afterResultInvalidation.status,
    "available",
  );
  assert.deepEqual(
    parVersion("10.2.2").abandonDetails.afterResultInvalidation,
    {
      status: "unavailable",
      value: null,
      unit: "count",
      reason_code: "compatibility_missing",
    },
  );
});

test("P09 sépare 10.2.4-rc.1 et 10.2.3, et la filtre seule", async (t) => {
  const source = journalCouvert(
    parcoursApresInvalidation("v-rc", "10.2.3", "10.2.4-rc.1"),
    parcoursApresInvalidation("v-10-2-3", "10.2.3"),
  );
  const post = await servirLaRestitution(t, source);
  const snapshot_id = await figerLe18(post, {
    intention: "eligibility_document",
  });
  const reponse = await post("/query", { snapshot_id, block_id: "P09" });
  assert.equal(reponse.meta.comparison.mode, "by_version");
  assert.equal(reponse.meta.abandonDetails, undefined);
  assert.equal(reponse.version_payloads.length, 2);
  for (const version of ["10.2.3", "10.2.4-rc.1"]) {
    const payload = reponse.version_payloads.find((v) =>
      v.version_ids.includes(version),
    );
    assert.equal(payload.abandonDetails.afterResultInvalidation.value, 1);
  }
  const filtree = await figerLe18(post, {
    intention: "eligibility_document",
    version_ids: ["10.2.4-rc.1"],
  });
  const { meta } = await post("/query", {
    snapshot_id: filtree,
    block_id: "P09",
  });
  assert.equal(meta.abandonDetails.afterResultInvalidation.value, 1);
});

test("P09 rend l’effectif indisponible pour une version incompatible sans parcours retenu", async (t) => {
  const source = journalCouvert(
    parcoursApresInvalidation("v-10-2-2", "10.2.2"),
    parcoursApresInvalidation("v-10-2-3", "10.2.3"),
  );
  const post = await servirLaRestitution(t, source);
  const effectif = async (version_ids) => {
    const snapshot_id = await figerLe18(post, {
      intention: "eligibility",
      version_ids,
    });
    const { meta } = await post("/query", { snapshot_id, block_id: "P09" });
    return meta.abandonDetails.afterResultInvalidation;
  };
  assert.deepEqual(await effectif(["10.2.2"]), {
    status: "unavailable",
    value: null,
    unit: "count",
    reason_code: "compatibility_missing",
  });
  assert.deepEqual(await effectif(["10.2.3"]), {
    status: "available",
    value: 0,
    unit: "count",
  });
});
