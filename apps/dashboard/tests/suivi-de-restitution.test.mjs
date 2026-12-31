import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { test } from "node:test";
import { suivreRestitution } from "../server/journal/suivi-de-restitution.mjs";

function repondre({ compte, bloc, statut, dureeMs = 12, interrompue = false }) {
  const res = new EventEmitter();
  res.locals = {};
  const req = {};
  const debut = performance.now();
  suivreRestitution(req, res, () => {
    if (compte) {
      res.locals.compte = { id: "compte-fictif" };
      req.body = {
        block_id: bloc,
        snapshot_id: "periode-fictive",
        local_filters: { service_ids: ["service-fictif"] },
      };
    } else {
      Object.defineProperty(req, "body", {
        get: () => assert.fail("Le corps reste inaccessible avant la session"),
      });
    }
    res.statusCode = statut;
    res.writableFinished = !interrompue;
    performance.now.mock.mockImplementation(() => debut + dureeMs);
    res.emit("close");
  });
}

function journal(t) {
  t.mock.method(performance, "now", () => 0);
  const trace = t.mock.method(console, "warn", () => {});
  return () => trace.mock.calls.map((appel) => appel.arguments);
}

test("distingue les 503 avant et après le contrôle d’accès sans reprendre les valeurs libres", (t) => {
  const lire = journal(t);
  repondre({ compte: false, statut: 503 });
  for (const bloc of ["P01", "P10", "ID08", "valeur-libre"])
    repondre({ compte: true, bloc, statut: 503 });
  const details = { statut: 503, dureeMs: 12 };
  assert.deepEqual(lire(), [
    ["Accès à la restitution", details],
    ["Restitution du dashboard", { ...details, bloc: "P01" }],
    ["Restitution de courbe", { ...details, bloc: "P10" }],
    ["Restitution de courbe", { ...details, bloc: "ID08" }],
    ["Restitution du dashboard", { ...details, bloc: "inconnu" }],
  ]);
});

test("conserve le seuil de dix secondes et les interruptions des deux courbes", (t) => {
  const lire = journal(t);
  const reponse = { compte: true, statut: 200, bloc: "P10" };
  repondre({ compte: false, statut: 401 });
  repondre({ ...reponse, bloc: "P01", dureeMs: 10000 });
  repondre({ ...reponse, dureeMs: 9999 });
  repondre({ ...reponse, dureeMs: 10000 });
  repondre({ ...reponse, bloc: "ID08", interrompue: true });
  assert.deepEqual(lire(), [
    ["Restitution de courbe", { bloc: "P10", statut: 200, dureeMs: 10000 }],
    [
      "Restitution de courbe",
      { bloc: "ID08", statut: "interrompue", dureeMs: 12 },
    ],
  ]);
});
