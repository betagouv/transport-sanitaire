import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { localToday, rangeForPreset } from "../periode.js";
import {
  blocsDePage,
  cartesSimulations,
  detailAbandonsApresInvalidation,
  lignesDuTableau,
} from "../presentation.js";

test("distingue sous P09 un effectif nul d’une couverture indisponible", () => {
  const libelle =
    "Simulations clôturées après invalidation du résultat, sans nouveau résultat";
  assert.equal(detailAbandonsApresInvalidation(0), `${libelle} : 0`);
  assert.equal(detailAbandonsApresInvalidation(2), `${libelle} : 2`);
  assert.equal(
    detailAbandonsApresInvalidation(null),
    `${libelle} : Indisponible`,
  );
});

test("présente trois cartes dans l’ordre de la maquette puis la courbe", async () => {
  const contenu = await readFile(
    new URL("../mesures.json", import.meta.url),
    "utf8",
  );
  const mesures = JSON.parse(contenu);
  const ids = blocsDePage("simulations", mesures).map((bloc) => bloc.id);
  assert.deepEqual(ids, ["S01", "S03", "S08", "S_TIME"]);
  assert.deepEqual(
    [...cartesSimulations.values()],
    [
      "Simulations initiées",
      "Simulations Éligibilité abouties",
      "Simulations avec un document de prescription affiché",
    ],
  );
  assert.equal(blocsDePage("issues_documents", mesures).length, 11);
});

test("applique les raccourcis en jours civils de Paris", () => {
  const jour = localToday(new Date("2026-03-31T22:30:00Z"));
  assert.equal(jour, "2026-04-01");
  assert.deepEqual(rangeForPreset("last7", jour), {
    start: "2026-03-26",
    end: jour,
  });
  assert.deepEqual(rangeForPreset("quarter", jour), { start: jour, end: jour });
});

test("présente les motifs observés et conserve les modes à zéro au sein d’une issue observée", () => {
  const ligne = (issue, n) => ({
    dimensions: [{ id: issue }],
    metrics: [{ key: "count", cell: { value: n } }],
  });
  const rows = [ligne("PMT", 0), ligne("PMT", 3), ligne("DAP", 0)];
  assert.deepEqual(lignesDuTableau("ID07", rows), [rows[1]]);
  assert.deepEqual(lignesDuTableau("V08", rows), rows.slice(0, 2));
  assert.deepEqual(lignesDuTableau("V09", rows), rows.slice(0, 2));
  assert.deepEqual(lignesDuTableau("A08", rows), rows);
});
