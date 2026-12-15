// @vitest-environment node

import { afterEach, describe, expect, it } from "vitest";
import { MemoryJournal } from "../../../server/journal/memory-journal.adapter.ts";
import type { Referentiel } from "../../../shared/referentiel.port.ts";
import { snapshotReferentiel } from "../../../shared/snapshot-referentiel.adapter.ts";
import { type AppDeTest, demarrer, postTo } from "../server/serveur-de-test.ts";
import { simulationStarted } from "./evenements.ts";

let app: AppDeTest;
afterEach(() => app.close());

describe("la collecte vérifie le rattachement d'un événement", () => {
  it("garde un événement dont l'établissement et le service sont au référentiel", async () => {
    const journal = await collecteSur();

    const { status } = await collecter(simulationStarted);

    expect(status).toBe(204);
    expect(await journal.find("s-1:1")).toBeDefined();
    expect(journal.quarantined).toEqual([]);
  });

  it("garde le nom de l'établissement et du service, lus au référentiel", async () => {
    const journal = await collecteSur();

    await collecter(simulationStarted);

    expect((await journal.find("s-1:1"))?.names).toEqual({
      establishment: "CHU Grenoble Alpes",
      service: "Cardiologie",
    });
  });

  it("garde le nom qu'un établissement portait, une fois retiré du référentiel", async () => {
    const { referentiel, etablissements } = await referentielQuiCompte();
    const journal = await collecteSur(referentiel);
    await collecter(simulationStarted);

    etablissements.splice(0, etablissements.length);

    expect((await journal.find("s-1:1"))?.names.establishment).toBe(
      "CHU Grenoble Alpes",
    );
  });

  it("garde un événement sans rattachement : le référentiel n'a pas répondu", async () => {
    const journal = await collecteSur();
    const { establishment_id, service_id, ...sansRattachement } =
      simulationStarted;

    const { status } = await collecter(sansRattachement);

    expect(status).toBe(204);
    expect((await journal.find("s-1:1"))?.names).toEqual({});
  });

  it("met en quarantaine un établissement inconnu, et le compte", async () => {
    const journal = await collecteSur();
    const inconnu = { ...simulationStarted, establishment_id: "e_inconnu" };

    const { status } = await collecter(inconnu);

    expect(status).toBe(422);
    expect(await journal.find("s-1:1")).toBeUndefined();
    expect(journal.quarantined).toEqual([
      {
        entry: expect.objectContaining({ event: inconnu }),
        reason: "unknown_establishment",
      },
    ]);
  });

  it("met en quarantaine un service d'un autre établissement", async () => {
    const journal = await collecteSur();

    const { status } = await collecter({
      ...simulationStarted,
      service_id: "s_chambery_urgences",
    });

    expect(status).toBe(422);
    expect(await journal.find("s-1:1")).toBeUndefined();
    expect(journal.quarantined.map((q) => q.reason)).toEqual([
      "service_outside_establishment",
    ]);
  });

  it("refuse un service sans établissement : hors contrat, il n'est ni gardé ni mis en quarantaine", async () => {
    const journal = await collecteSur();
    const { establishment_id, ...sansEtablissement } = simulationStarted;

    const { status } = await collecter(sansEtablissement);

    expect(status).toBe(400);
    expect(await journal.find("s-1:1")).toBeUndefined();
    expect(journal.quarantined).toEqual([]);
  });

  it("met en quarantaine un service inconnu", async () => {
    const journal = await collecteSur();

    await collecter({ ...simulationStarted, service_id: "s_inconnu" });

    expect(journal.quarantined.map((q) => q.reason)).toEqual([
      "service_outside_establishment",
    ]);
  });
});

describe("la collecte lit le référentiel en cache", () => {
  it("ne relit pas le référentiel à chaque événement", async () => {
    const { referentiel, lectures } = await referentielQuiCompte();
    await collecteSur(referentiel);

    for (const sequence of [1, 2, 3, 4, 5]) {
      await collecter({
        ...simulationStarted,
        event_id: `s-1:${sequence}`,
        sequence,
      });
    }

    expect(lectures).toEqual(["etablissements", "services e_chu_grenoble"]);
  });

  it("relit le référentiel pour un établissement qu'il ne connaît pas encore", async () => {
    const { referentiel, etablissements } = await referentielQuiCompte();
    const journal = await collecteSur(referentiel);
    await collecter(simulationStarted);

    etablissements.push({ id: "e_cree", libelle: "CH de Voiron" });
    const { status } = await collecter({
      ...simulationStarted,
      event_id: "s-2:1",
      simulation_id: "s-2",
      establishment_id: "e_cree",
      service_id: undefined,
    });

    expect(status).toBe(204);
    expect(await journal.find("s-2:1")).toBeDefined();
  });

  it("répond 503 si le référentiel ne répond pas : le navigateur réessaie", async () => {
    const journal = await collecteSur({
      ...snapshotReferentiel,
      listerEtablissements: async () => {
        throw new Error("Grist ne répond pas");
      },
    });

    const { status } = await collecter(simulationStarted);

    expect(status).toBe(503);
    expect(await journal.find("s-1:1")).toBeUndefined();
    expect(journal.quarantined).toEqual([]);
  });
});

async function collecteSur(referentiel: Referentiel = snapshotReferentiel) {
  const journal = new MemoryJournal();
  app = await demarrer(referentiel, { journal });
  return journal;
}

const collecter = (evenement: unknown) =>
  postTo(app.base, "/api/journal/v1/events", evenement);

async function referentielQuiCompte() {
  const lectures: string[] = [];
  const etablissements = [
    ...(await snapshotReferentiel.listerEtablissements()),
  ];
  const referentiel: Referentiel = {
    async listerEtablissements() {
      lectures.push("etablissements");
      return etablissements;
    },
    async listerServices(etabId) {
      lectures.push(`services ${etabId}`);
      return snapshotReferentiel.listerServices(etabId);
    },
  };
  return { referentiel, lectures, etablissements };
}
