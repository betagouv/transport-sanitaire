import assert from "node:assert/strict";
import { test } from "node:test";
import { JournalClient } from "../server/journal/journal-client.mjs";

const entry = {
  received_at: "2026-01-01T10:00:00Z",
  environment: "test",
  commit_sha: "test",
  schema_version: 1,
  event: { event_id: "heure-10", type: "alive" },
};

test("lit aussi la dernière page non vide et transmet le curseur opaque", async () => {
  const cursors = [];
  const client = new JournalClient("jeton-de-test", (url, options) => {
    assert.equal(
      url.origin,
      "https://simulateur.transportsanitaire.beta.gouv.fr",
    );
    assert.equal(url.searchParams.get("limit"), "1");
    assert.equal(options.headers.Authorization, "Bearer jeton-de-test");
    assert.equal(options.redirect, "error");
    cursors.push(url.searchParams.get("after"));
    return Response.json({
      entries: [entry],
      next: cursors.length === 1 ? "opaque+/=" : null,
    });
  });
  const result = await Array.fromAsync(
    client.pages({ after: "départ", limit: 1 }),
  );
  assert.deepEqual(cursors, ["départ", "opaque+/="]);
  assert.equal(result.flatMap((page) => page.entries).length, 2);
});

test("distingue journal vide, réponse illisible et accès refusé", async () => {
  const read = (response) =>
    Array.fromAsync(new JournalClient("test", () => response).pages());
  assert.deepEqual(await read(Response.json({ entries: [], next: null })), [
    { entries: [], next: null },
  ]);
  await assert.rejects(
    read(Response.json({ entries: [{}], next: null })),
    /Format/,
  );
  await assert.rejects(read(new Response(null, { status: 401 })), /HTTP 401/);
});

test("interrompt la lecture si le serveur renvoie un curseur déjà lu", async () => {
  const client = new JournalClient("test", () =>
    Response.json({ entries: [entry], next: "A" }),
  );
  await assert.rejects(Array.fromAsync(client.pages()), /répété/);
});

test("ne restitue pas le corps d’une page illisible", async () => {
  const marqueur = "marqueur-fictif-de-page";
  const client = new JournalClient(
    "test",
    () => new Response(`<${marqueur}>`, { status: 200 }),
  );
  await assert.rejects(Array.fromAsync(client.pages()), (erreur) => {
    assert.equal(erreur.message, "Format de page du journal inattendu.");
    assert.equal(erreur.message.includes(marqueur), false);
    return true;
  });
});
