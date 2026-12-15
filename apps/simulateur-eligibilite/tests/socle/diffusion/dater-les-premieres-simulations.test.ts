// @vitest-environment node

import { afterEach, describe, expect, it } from "vitest";
import { DaterLesPremieresSimulations } from "../../../server/diffusion/dater-les-premieres-simulations.usecase.ts";
import { EtablissementsDiffusesGrist } from "../../../server/diffusion/etablissements-diffuses-grist.adapter.ts";
import { GristApiClient } from "../../../server/grist/grist-api.client.ts";
import { JournalEntry } from "../../../server/journal/journal-entry.entity.ts";
import { MemoryJournal } from "../../../server/journal/memory-journal.adapter.ts";
import { simulationStarted } from "../journal/evenements.ts";
import {
  demarrerGrist,
  type GristDeTest,
  type Ligne,
} from "../server/grist-de-test.ts";

const ENVIRONNEMENT = "production";

let grist: GristDeTest;
afterEach(() => grist.close());

function jour(iso: string): number {
  return Date.parse(iso) / 1000;
}

function etablissement(
  ligne: number,
  id: number,
  dates: { diffusion?: string; premiereSimulation?: string } = {},
): Ligne {
  return {
    id: ligne,
    fields: {
      Id2: id,
      Nom: `Établissement fictif ${id}`,
      Date_premiere_diffusion: dates.diffusion ? jour(dates.diffusion) : null,
      Date_premiere_simulation: dates.premiereSimulation
        ? jour(dates.premiereSimulation)
        : null,
    },
  };
}

type Parcours = {
  etablissement: string;
  demarre: string;
  p1?: string | string[];
  is_test?: boolean;
  environnement?: string;
};

async function journalDe(...parcours: Parcours[]): Promise<MemoryJournal> {
  const journal = new MemoryJournal();
  for (const [rang, un] of parcours.entries()) {
    for (const entree of entreesDe(`s-${rang}`, un)) {
      await journal.append(entree);
    }
  }
  return journal;
}

function entreesDe(simulation: string, parcours: Parcours): JournalEntry[] {
  const { etablissement, demarre, p1, is_test = false } = parcours;
  const environnement = parcours.environnement ?? ENVIRONNEMENT;
  const debut = {
    ...simulationStarted,
    event_id: `${simulation}:1`,
    simulation_id: simulation,
    occurred_at: demarre,
    establishment_id: etablissement,
    is_test,
  };
  const arrivees = p1 === undefined ? [] : [p1].flat();
  const evenements = [
    debut,
    ...arrivees.map((occurred_at, rang) => ({
      ...debut,
      event_id: `${simulation}:${rang + 2}`,
      sequence: rang + 2,
      type: "phase_entered" as const,
      screen: "P1" as const,
      occurred_at,
    })),
  ];
  return evenements.map(
    (evenement) =>
      new JournalEntry(evenement, demarre, environnement, "f30aafe"),
  );
}

async function dater(lignes: Ligne[], journal: MemoryJournal) {
  grist = await demarrerGrist({ Etablissements: lignes });
  const client = new GristApiClient({ docUrl: grist.docUrl, cleApi: "test" });
  return new DaterLesPremieresSimulations(
    new EtablissementsDiffusesGrist(client),
    journal,
    ENVIRONNEMENT,
  );
}

function premiereSimulationDe(ligne: number): unknown {
  return grist.tables.Etablissements?.find((l) => l.id === ligne)?.fields
    .Date_premiere_simulation;
}

const DIFFUSE_LE_18 = { diffusion: "2026-11-18" };

describe("la date de première simulation après diffusion", () => {
  it("est le jour à Paris de la première arrivée en P1", async () => {
    const journal = await journalDe(
      {
        etablissement: "20",
        demarre: "2026-11-20T09:00:00.000Z",
        p1: "2026-11-20T09:05:00.000Z",
      },
      {
        etablissement: "20",
        demarre: "2026-11-18T23:20:00.000Z",
        p1: "2026-11-18T23:30:00.000Z",
      },
    );
    const usecase = await dater([etablissement(1, 20, DIFFUSE_LE_18)], journal);

    expect(await usecase.execute()).toEqual({ diffuses: 1, notees: 1 });
    expect(premiereSimulationDe(1)).toBe(jour("2026-11-19"));
  });

  it("ne compte pas une simulation démarrée avant la diffusion, même arrivée en P1 après", async () => {
    const journal = await journalDe({
      etablissement: "20",
      demarre: "2026-11-17T22:30:00.000Z",
      p1: "2026-11-18T10:00:00.000Z",
    });
    const usecase = await dater([etablissement(1, 20, DIFFUSE_LE_18)], journal);

    await usecase.execute();

    expect(premiereSimulationDe(1)).toBeNull();
    expect(grist.miseAJour).toEqual([]);
  });

  it("compte une simulation démarrée le jour de la diffusion à Paris, encore la veille en UTC", async () => {
    const journal = await journalDe({
      etablissement: "20",
      demarre: "2026-11-17T23:30:00.000Z",
      p1: "2026-11-17T23:35:00.000Z",
    });
    const usecase = await dater([etablissement(1, 20, DIFFUSE_LE_18)], journal);

    await usecase.execute();

    expect(premiereSimulationDe(1)).toBe(jour("2026-11-18"));
  });

  it("retient le premier P1 qui suit le démarrage, même précédé d'un P1 plus ancien", async () => {
    const journal = await journalDe({
      etablissement: "20",
      demarre: "2026-11-19T10:00:00.000Z",
      p1: ["2026-11-19T09:55:00.000Z", "2026-11-19T10:05:00.000Z"],
    });
    const usecase = await dater([etablissement(1, 20, DIFFUSE_LE_18)], journal);

    expect(await usecase.execute()).toEqual({ diffuses: 1, notees: 1 });
    expect(premiereSimulationDe(1)).toBe(jour("2026-11-19"));
  });

  it("ignore un test, un autre environnement et une simulation restée en P0", async () => {
    const journal = await journalDe(
      {
        etablissement: "20",
        demarre: "2026-11-19T09:00:00.000Z",
        p1: "2026-11-19T09:05:00.000Z",
        is_test: true,
      },
      {
        etablissement: "20",
        demarre: "2026-11-19T09:00:00.000Z",
        p1: "2026-11-19T09:05:00.000Z",
        environnement: "simulateur-transports-sanitaires-staging",
      },
      { etablissement: "20", demarre: "2026-11-19T09:00:00.000Z" },
    );
    const usecase = await dater([etablissement(1, 20, DIFFUSE_LE_18)], journal);

    await usecase.execute();

    expect(grist.miseAJour).toEqual([]);
  });

  it("n'écrit ni pour le parent des structures, ni pour un établissement sans diffusion", async () => {
    const simulation = {
      demarre: "2026-11-19T09:00:00.000Z",
      p1: "2026-11-19T09:05:00.000Z",
    };
    const journal = await journalDe(
      { etablissement: "11", ...simulation },
      { etablissement: "30", ...simulation },
    );
    const usecase = await dater(
      [etablissement(1, 11, DIFFUSE_LE_18), etablissement(2, 30)],
      journal,
    );

    expect(await usecase.execute()).toEqual({ diffuses: 0, notees: 0 });
    expect(grist.miseAJour).toEqual([]);
  });

  it("n'écrit plus rien au second passage", async () => {
    const journal = await journalDe({
      etablissement: "20",
      demarre: "2026-11-19T09:00:00.000Z",
      p1: "2026-11-19T09:05:00.000Z",
    });
    const usecase = await dater([etablissement(1, 20, DIFFUSE_LE_18)], journal);

    await usecase.execute();
    expect(await usecase.execute()).toEqual({ diffuses: 1, notees: 0 });

    expect(grist.miseAJour).toHaveLength(1);
  });

  it("remplace la date en place par une date observée plus tôt", async () => {
    const journal = await journalDe({
      etablissement: "20",
      demarre: "2026-11-19T09:00:00.000Z",
      p1: "2026-11-19T09:05:00.000Z",
    });
    const enPlace = { ...DIFFUSE_LE_18, premiereSimulation: "2026-11-25" };
    const usecase = await dater([etablissement(1, 20, enPlace)], journal);

    await usecase.execute();

    expect(premiereSimulationDe(1)).toBe(jour("2026-11-19"));
  });

  it("garde la date en place quand le journal n'observe rien", async () => {
    const enPlace = { ...DIFFUSE_LE_18, premiereSimulation: "2026-11-25" };
    const usecase = await dater(
      [etablissement(1, 20, enPlace)],
      await journalDe(),
    );

    await usecase.execute();

    expect(grist.miseAJour).toEqual([]);
  });

  it("vide une date en place antérieure à la diffusion quand rien n'est observé depuis", async () => {
    const enPlace = {
      diffusion: "2026-12-01",
      premiereSimulation: "2026-11-20",
    };
    const usecase = await dater(
      [etablissement(1, 20, enPlace)],
      await journalDe(),
    );

    await usecase.execute();

    expect(premiereSimulationDe(1)).toBeNull();
    expect(grist.miseAJour).toHaveLength(1);
  });
});
