import assert from "node:assert/strict";
import { test } from "node:test";
import { construire } from "../server/journal/cohorte.mjs";
import { dimensions } from "../server/journal/dimensions.mjs";
import { etablissements } from "../server/journal/etablissements.mjs";
import { indicateurs } from "../server/journal/indicateurs.mjs";
import {
  diffusionsDu18,
  simulation,
  sourceDuCasChiffre,
} from "./cas-chiffre.fixtures.mjs";

const metric = (r, k) => r.metrics.find((x) => x.key === k).cell;

test("laisse hors de l’adoption un établissement saisi que la liste ne dit pas déployé", () => {
  const source = sourceDuCasChiffre();
  source.events.push(...simulation("saisi-1", "hopital-saisi", "2026-11-18"));
  const cohorte = construire(
    source,
    { from: "2026-11-18", to: "2026-11-18" },
    {},
  );
  const read = (block_id) =>
    etablissements(cohorte, { block_id }, { diffusions: diffusionsDu18() });
  assert.equal(indicateurs(cohorte).values.S01.metrics[0].cell.value, 5);
  assert.deepEqual(
    read("A08").data.rows.map((r) => r.dimensions[0].id),
    ["hopital-a", "hopital-saisi", "hopital-b"],
  );
  assert.equal(metric(read("A01").data, "count").value, 1);
  assert.equal(metric(read("A01").data, "denominator").value, 2);
});

test("compte au global une simulation sans établissement, rangée en « Établissement non renseigné »", () => {
  const source = sourceDuCasChiffre();
  const sansEtablissement = simulation("sans-referentiel", null, "2026-11-18");
  delete sansEtablissement[0].establishment_id;
  source.events.push(...sansEtablissement);
  const cohorte = construire(
    source,
    { from: "2026-11-18", to: "2026-11-18" },
    {},
  );
  const read = (block_id) =>
    etablissements(cohorte, { block_id }, { diffusions: diffusionsDu18() });
  assert.equal(indicateurs(cohorte).values.S01.metrics[0].cell.value, 5);
  assert.deepEqual(
    read("A08").data.rows.map((r) => r.dimensions[0]),
    [
      {
        key: "establishment",
        id: "hopital-a",
        label: "hopital-a",
        status: "available",
      },
      {
        key: "establishment",
        id: null,
        label: "Établissement non renseigné",
        status: "not_provided",
      },
      {
        key: "establishment",
        id: "hopital-b",
        label: "hopital-b",
        status: "available",
      },
    ],
  );
  assert.equal(metric(read("A01").data, "count").value, 1);
  assert.equal(metric(read("A01").data, "denominator").value, 2);
});

test("décocher une catégorie conserve les simulations sans établissement tant que leur option reste cochée", async () => {
  const source = sourceDuCasChiffre();
  const jour = "2026-11-18";
  const sans = simulation("sans", null, jour, "ISSUE_NON_ELIGIBLE");
  delete sans[0].establishment_id;
  source.events.push(...sans);
  const { establishments } = await dimensions(source.events);
  const choix = establishments.filter((e) => e.id !== "11").map((e) => e.id);
  assert.deepEqual(
    establishments.find((e) => e.id === ""),
    {
      id: "",
      label: "Sans établissement renseigné",
    },
  );
  const mesurer = (ids) => {
    const c = construire(
      source,
      { from: jour, to: jour },
      { establishment_ids: ids },
    );
    const { values } = indicateurs(c);
    return [values.S01, values.S03].map((v) => metric(v, "count").value);
  };
  assert.deepEqual(mesurer([]), [5, 2]);
  assert.deepEqual(mesurer(["11"]), [3, 1]);
  assert.deepEqual(mesurer(choix), [2, 1]);
  assert.deepEqual(mesurer(["hopital-a"]), [1, 0]);
  assert.deepEqual(mesurer([""]), [1, 1]);
});

test("l’option sans établissement ne crée aucun déploiement", () => {
  const deployes = (ids) =>
    diffusionsDu18()
      .dansLaSelection({ establishment_ids: ids })
      .deployesAu("2026-11-18");
  assert.deepEqual(deployes(["hopital-a", ""]), ["hopital-a"]);
  assert.deepEqual(deployes([""]), []);
});
