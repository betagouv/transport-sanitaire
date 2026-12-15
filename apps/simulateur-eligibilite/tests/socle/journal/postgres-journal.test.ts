// @vitest-environment node

import { PGlite } from "@electric-sql/pglite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { JournalEntry } from "../../../server/journal/journal-entry.entity.ts";
import { PostgresJournal } from "../../../server/journal/postgres-journal.adapter.ts";
import type { Sql } from "../../../server/postgres/postgres.client.ts";
import { BUILD, simulationStarted } from "./evenements.ts";

let base: PGlite;
let journal: PostgresJournal;

beforeEach(() => {
  base = new PGlite();
  journal = new PostgresJournal(base);
});
afterEach(() => base.close());

const recu = (event: object) =>
  new JournalEntry(
    { ...simulationStarted, ...event },
    "2026-11-12T09:00:01.000Z",
    "staging",
    "f30aafe",
    1,
  );

const lignes = async (table: string, colonnes: string) =>
  (await base.query(`SELECT ${colonnes} FROM ${table} ORDER BY id`)).rows;

describe("journal dans PostgreSQL", () => {
  it("relit l'événement écrit tel qu'il est arrivé", async () => {
    await journal.append(recu({}));

    expect(await journal.find("s-1:1")).toEqual(recu({}));
    expect(await journal.find("s-1:2")).toBeUndefined();
  });

  it("retente la création des tables à la requête suivante quand elle échoue", async () => {
    let echecs = 1;
    const capricieux: Sql = {
      async query<Row>(text: string, params?: unknown[]) {
        if (text.startsWith("CREATE TABLE") && echecs-- > 0) {
          throw new Error("base momentanément indisponible");
        }
        return (await base.query(text, params)) as { rows: Row[] };
      },
    };
    const journalCapricieux = new PostgresJournal(capricieux);

    await expect(journalCapricieux.append(recu({}))).rejects.toThrow();
    await journalCapricieux.append(recu({}));

    expect(await journalCapricieux.find("s-1:1")).toEqual(recu({}));
  });

  it("n'écrit qu'une fois un événement déjà gardé", async () => {
    await journal.append(recu({}));
    await journal.append(recu({}));

    expect(await lignes("journal_events", "event_id")).toEqual([
      { event_id: "s-1:1" },
    ]);
  });

  it("garde une collision et une quarantaine à part, avec sa raison", async () => {
    const collision = recu({ service_id: "s_grenoble_pneumo" });
    const inconnu = recu({ event_id: "s-1:2", establishment_id: "e_x" });

    await journal.setAside(collision);
    await journal.quarantine(inconnu, "unknown_establishment");

    expect(await lignes("journal_collisions", "payload")).toEqual([
      { payload: collision.event },
    ]);
    expect(await lignes("journal_quarantine", "event_id, reason")).toEqual([
      { event_id: "s-1:2", reason: "unknown_establishment" },
    ]);
    expect(await journal.find("s-1:2")).toBeUndefined();
  });

  it("écrit l'établissement, le service et le commit en colonnes", async () => {
    await journal.append(recu({}));
    await journal.append(
      recu({
        event_id: "s-2:1",
        establishment_id: undefined,
        service_id: "autre",
      }),
    );

    expect(
      await lignes(
        "journal_events",
        "establishment_id, service_id, commit_sha",
      ),
    ).toEqual([
      {
        establishment_id: "e_chu_grenoble",
        service_id: "s_grenoble_cardio",
        commit_sha: "f30aafe",
      },
      { establishment_id: null, service_id: "autre", commit_sha: "f30aafe" },
    ]);
  });

  it("écrit et relit les noms du rattachement", async () => {
    const nomme = new JournalEntry(
      simulationStarted,
      "2026-11-12T09:00:01.000Z",
      "staging",
      "f30aafe",
      1,
      { establishment: "CHU Grenoble Alpes", service: "Cardiologie" },
    );

    await journal.append(nomme);

    expect(
      await lignes("journal_events", "establishment_name, service_name"),
    ).toEqual([
      { establishment_name: "CHU Grenoble Alpes", service_name: "Cardiologie" },
    ]);
    expect(await journal.find("s-1:1")).toEqual(nomme);
  });

  it("ajoute les colonnes des noms à une table créée sans elles", async () => {
    await journal.append(recu({}));
    await base.query(
      "ALTER TABLE journal_events DROP COLUMN establishment_name, DROP COLUMN service_name",
    );

    const relance = new PostgresJournal(base);
    await relance.append(recu({ event_id: "s-1:2", sequence: 2 }));

    expect(await relance.find("s-1:1")).toEqual(recu({}));
    expect(await relance.find("s-1:2")).toBeDefined();
  });

  it("retrouve la mesure d'un document de la simulation", async () => {
    const mesure = recu({
      event_id: "s-1:7",
      type: "document_typography_measured",
      document_id: "d-1",
    });
    await journal.append(recu({}));
    await journal.append(mesure);

    expect(await journal.findMeasurement("s-1", "d-1")).toEqual(mesure);
    expect(await journal.findMeasurement("s-1", "d-2")).toBeUndefined();
  });

  it("laisse le rattachement vide sur le signe de vie", async () => {
    await journal.append(
      JournalEntry.alive(new Date("2026-11-16T10:00:00Z"), BUILD, "staging"),
    );

    expect(
      await lignes(
        "journal_events",
        "simulation_id, establishment_id, service_id",
      ),
    ).toEqual([
      { simulation_id: null, establishment_id: null, service_id: null },
    ]);
  });

  it("donne les entrées dans l'ordre d'arrivée, page par page", async () => {
    for (const n of [1, 2, 3]) {
      await journal.append(recu({ event_id: `s-1:${n}`, sequence: n }));
    }

    const premiere = await journal.pageAfter(undefined, 2);
    const derniere = await journal.pageAfter(premiere.next ?? undefined, 2);

    expect(
      [premiere, derniere].map(({ entries }) => entries.map((e) => e.eventId)),
    ).toEqual([["s-1:1", "s-1:2"], ["s-1:3"]]);
    expect(derniere.next).toBeNull();
  });
});

describe("les simulations démarrées dans un établissement, dans PostgreSQL", () => {
  const ENTREE_EN_P1 = { type: "phase_entered", screen: "P1" };

  async function parcours(
    simulation: string,
    environnement: string,
    debut: object,
    ...suite: object[]
  ) {
    for (const [rang, event] of [debut, ...suite].entries()) {
      await journal.append(
        new JournalEntry(
          {
            ...simulationStarted,
            simulation_id: simulation,
            event_id: `${simulation}:${rang + 1}`,
            sequence: rang + 1,
            ...event,
          },
          "2026-11-20T09:00:00.000Z",
          environnement,
          "f30aafe",
        ),
      );
    }
  }

  it("donne le démarrage et la première arrivée en P1 de chaque simulation", async () => {
    await parcours(
      "s-1",
      "production",
      { occurred_at: "2026-11-19T10:00:00.000+01:00" },
      { ...ENTREE_EN_P1, occurred_at: "2026-11-19T10:05:00.000+01:00" },
      { ...ENTREE_EN_P1, occurred_at: "2026-11-19T10:09:00.000+01:00" },
    );

    expect(await journal.reachingP1(["e_chu_grenoble"], "production")).toEqual([
      {
        establishmentId: "e_chu_grenoble",
        startedAt: new Date("2026-11-19T09:00:00.000Z"),
        reachedP1At: new Date("2026-11-19T09:05:00.000Z"),
      },
    ]);
  });

  it("ignore un P1 antérieur au démarrage et garde le suivant", async () => {
    await parcours(
      "s-1",
      "production",
      { occurred_at: "2026-11-19T10:00:00.000Z" },
      { ...ENTREE_EN_P1, occurred_at: "2026-11-19T09:55:00.000Z" },
      { ...ENTREE_EN_P1, occurred_at: "2026-11-19T10:05:00.000Z" },
    );

    expect(await journal.reachingP1(["e_chu_grenoble"], "production")).toEqual([
      {
        establishmentId: "e_chu_grenoble",
        startedAt: new Date("2026-11-19T10:00:00.000Z"),
        reachedP1At: new Date("2026-11-19T10:05:00.000Z"),
      },
    ]);
  });

  it("écarte un test, un autre environnement, un autre établissement et une simulation sans P1", async () => {
    await parcours("s-1", "production", { is_test: true }, ENTREE_EN_P1);
    await parcours("s-2", "staging", {}, ENTREE_EN_P1);
    await parcours(
      "s-3",
      "production",
      { establishment_id: "e_autre", service_id: undefined },
      ENTREE_EN_P1,
    );
    await parcours("s-4", "production", {});

    expect(await journal.reachingP1(["e_chu_grenoble"], "production")).toEqual(
      [],
    );
  });
});
