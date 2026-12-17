import assert from "node:assert/strict";
import { test } from "node:test";
import express from "express";
import { Sante } from "../server/sante.mjs";

async function appeler(base) {
  const app = express();
  app.get("/api/sante", new Sante(base).routes());
  const serveur = app.listen(0);
  const { port } = serveur.address();
  const reponse = await fetch(`http://127.0.0.1:${port}/api/sante`);
  const corps = await reponse.json();
  serveur.close();
  return { statut: reponse.status, corps };
}

test("répond 200 quand la base répond", async () => {
  const base = { query: async () => ({ rows: [{ "?column?": 1 }] }) };
  assert.deepEqual(await appeler(base), { statut: 200, corps: { base: true } });
});

test("répond 503 quand la base est injoignable", async () => {
  const base = {
    query: async () => {
      throw new Error("connexion refusée");
    },
  };
  assert.deepEqual(await appeler(base), {
    statut: 503,
    corps: { base: false },
  });
});
