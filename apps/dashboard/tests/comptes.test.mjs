// Exerce les parcours du propriétaire et d'un lecteur sur PostgreSQL embarqué.
import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import express from "express";
import { accesRoutes } from "../server/acces/acces.routes.mjs";
import { Comptes } from "../server/acces/comptes.mjs";
import { MotDePasse } from "../server/acces/mot-de-passe.mjs";

test("le propriétaire attribue, remplace et révoque un accès nominatif", async (t) => {
  const pg = await PGlite.create();
  t.after(() => pg.close());
  const db = {
    query: (sql, params) =>
      sql.includes("CREATE TABLE") ? pg.exec(sql) : pg.query(sql, params),
  };
  const comptes = new Comptes(db);
  await comptes.initialiser(
    "proprietaire@example.invalid",
    await MotDePasse.empreinte("un-secret-pour-le-test"),
  );
  const app = express();
  app.use(express.json());
  const origin = "https://dashboard.example.invalid";
  app.use("/api", accesRoutes(comptes, origin));
  app.get("/api/donnees", (_req, res) => res.json({ ok: true }));
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const call = (path, body, cookie, source = origin) =>
    fetch(`http://127.0.0.1:${server.address().port}/api${path}`, {
      method: body ? "POST" : "GET",
      headers: {
        "content-type": "application/json",
        origin: source,
        ...(cookie ? { cookie } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  await verifierAcces(call);
});
async function verifierAcces(call) {
  const login = (email, password) => call("/auth/login", { email, password });
  assert.equal((await call("/donnees")).status, 401);
  const connecte = await login(
    "proprietaire@example.invalid",
    "un-secret-pour-le-test",
  );
  assert.equal(connecte.status, 204);
  const header = connecte.headers.get("set-cookie");
  assert.match(header, /HttpOnly; Secure/);
  const owner = header.split(";")[0];
  const body = {
    email: "lecteur@example.invalid",
    password: "mot-de-passe-attribue",
  };
  assert.equal(
    (
      await call(
        "/admin/accounts",
        body,
        owner,
        "https://externe.example.invalid",
      )
    ).status,
    403,
  );
  assert.equal((await call("/admin/accounts", body, owner)).status, 201);
  const comptes = await (
    await call("/admin/accounts", undefined, owner)
  ).json();
  const id = comptes.find((c) => c.email === body.email).id;
  await verifierLecteur(call, login, body, id, owner);
}
async function verifierLecteur(call, login, body, id, owner) {
  const reader = (await login(body.email, body.password)).headers
    .get("set-cookie")
    .split(";")[0];
  assert.equal((await call("/donnees", undefined, reader)).status, 200);
  assert.equal((await call("/admin/accounts", undefined, reader)).status, 403);
  assert.equal((await login(body.email, body.password)).status, 204);
  const password = "autre-mot-de-passe";
  assert.equal(
    (await call(`/admin/accounts/${id}/password`, { password }, owner)).status,
    200,
  );
  assert.equal((await call("/donnees", undefined, reader)).status, 401);
  assert.equal((await login(body.email, body.password)).status, 401);
  const fresh = (await login(body.email, password)).headers
    .get("set-cookie")
    .split(";")[0];
  assert.equal(
    (await call(`/admin/accounts/${id}/revoke`, {}, owner)).status,
    200,
  );
  assert.equal((await call("/donnees", undefined, fresh)).status, 401);
}
