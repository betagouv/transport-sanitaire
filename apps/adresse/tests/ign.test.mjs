import assert from "node:assert/strict";
import { test } from "node:test";
import { Ign } from "../server/ign.mjs";

async function appeler(appel, body) {
  const res = {
    code: 200,
    set(k, v) {
      assert.equal(k, "Cache-Control");
      assert.equal(v, "no-store");
      return this;
    },
    status(code) {
      this.code = code;
      return this;
    },
    json(data) {
      this.data = data;
      return this;
    },
  };
  return new Ign(appel).route()({ body }, res);
}

test("transmet la seule adresse et distingue numéro, commune et point incomplet", async () => {
  const properties = {
    type: "housenumber",
    housenumber: "1",
    id: "a",
    label: "1 rue A 21000 Dijon",
    street: "rue A",
    city: "Dijon",
    postcode: "21000",
    citycode: "21231",
  };
  const appel = async (url) => {
    assert.equal(url.origin, "https://data.geopf.fr");
    assert.deepEqual([...url.searchParams.keys()], ["q", "index", "limit"]);
    return Response.json({
      features: [
        { properties, geometry: { type: "Point", coordinates: [5, 47] } },
        { properties: { ...properties, type: "municipality" } },
        { properties },
        { properties: { ...properties, type: "street" } },
      ],
    });
  };
  const rep = await appeler(appel, { q: "1 rue A" });
  assert.deepEqual(
    rep.data.resultats.map((r) => r.type),
    ["numero", "commune"],
  );
  const cp = await appeler(appel, { q: "21000" });
  assert.deepEqual(cp.data.resultats, [
    { type: "commune", ville: "Dijon", cp: "21000", commune: "21231" },
  ]);
});

test("distingue recherche vide, panne IGN et saisie invalide", async () => {
  assert.equal(
    (await appeler(() => Response.json({ features: [] }), { q: "Rue A" })).data
      .total,
    0,
  );
  for (const appel of [
    () => Response.json({}),
    () => new Response(null, { status: 429 }),
    () => {
      throw new Error("donnée non journalisée");
    },
  ]) {
    const res = await appeler(appel, { q: "Rue A" });
    assert.equal(res.code, 503);
    assert.deepEqual(res.data, { erreur: "Recherche d’adresse indisponible." });
  }
  for (const body of [
    { q: "BP 150" },
    { q: "Rue A", nom: "Test" },
    { q: "x".repeat(161) },
  ]) {
    assert.equal((await appeler(assert.fail, body)).code, 400);
  }
  assert.equal((await appeler(assert.fail, { q: "21" })).data.recherche, false);
});
