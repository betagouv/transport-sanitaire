import type { RattachementDuParcours } from "../../shared/analytics/analytics-event.types.ts";
import type { Sql } from "../postgres/postgres.client.ts";
import type {
  Journal,
  NotInTheJournal,
  QuarantineReason,
} from "./journal.port.ts";
import {
  JournalEntry,
  type RattachementNames,
} from "./journal-entry.entity.ts";
import type {
  Cursor,
  FromTheStart,
  JournalPage,
  JournalPages,
} from "./journal-pages.port.ts";
import type {
  StartedSimulation,
  StartedSimulations,
} from "./started-simulations.port.ts";

export class PostgresJournal
  implements Journal, JournalPages, StartedSimulations
{
  readonly #sql: Sql;
  #tables: Promise<void> | undefined;

  constructor(sql: Sql) {
    this.#sql = sql;
  }

  async find(eventId: string): Promise<JournalEntry | NotInTheJournal> {
    const [row] = await this.#select("WHERE event_id = $1", [eventId]);
    return row && entryOf(row);
  }

  async findMeasurement(
    simulationId: string,
    documentId: string,
  ): Promise<JournalEntry | NotInTheJournal> {
    const rows = await this.#select(
      "WHERE simulation_id = $1 AND type = $2 ORDER BY id",
      [simulationId, MEASUREMENT],
    );
    return rows
      .map(entryOf)
      .find((entry) => entry.measures(simulationId, documentId));
  }

  async append(entry: JournalEntry): Promise<void> {
    await this.#insert(EVENTS, entry, "ON CONFLICT (event_id) DO NOTHING");
  }

  async setAside(collision: JournalEntry): Promise<void> {
    await this.#insert(COLLISIONS, collision);
  }

  async quarantine(entry: JournalEntry, reason: QuarantineReason) {
    await this.#ready();
    const values = [...valuesOf(entry), reason];
    await this.#sql.query(
      `INSERT INTO ${QUARANTINE} (${COLUMNS}, reason) VALUES (${placeholders(values)})`,
      values,
    );
  }

  async pageAfter(
    after: Cursor | FromTheStart,
    size: number,
  ): Promise<JournalPage> {
    const rows = await this.#select("WHERE id > $1 ORDER BY id LIMIT $2", [
      after ?? "0",
      size,
    ]);
    const last = rows.length === size ? rows.at(-1) : undefined;
    return { entries: rows.map(entryOf), next: last?.cursor ?? null };
  }

  async reachingP1(
    establishmentIds: string[],
    environment: string,
  ): Promise<StartedSimulation[]> {
    await this.#ready();
    const { rows } = await this.#sql.query<StartedRow>(STARTED_REACHING_P1, [
      environment,
      establishmentIds,
    ]);
    return rows.map((row) => ({
      establishmentId: row.establishment_id,
      startedAt: new Date(row.started_at),
      reachedP1At: new Date(row.reached_p1_at),
    }));
  }

  async #select(where: string, params: unknown[]): Promise<StoredRow[]> {
    await this.#ready();
    const { rows } = await this.#sql.query<StoredRow>(
      `SELECT ${STORED} FROM ${EVENTS} ${where}`,
      params,
    );
    return rows;
  }

  async #insert(table: string, entry: JournalEntry, onConflict = "") {
    await this.#ready();
    const values = valuesOf(entry);
    await this.#sql.query(
      `INSERT INTO ${table} (${COLUMNS}) VALUES (${placeholders(values)}) ${onConflict}`,
      values,
    );
  }

  #ready(): Promise<void> {
    this.#tables ??= createTables(this.#sql).catch((err: unknown) => {
      this.#tables = undefined;
      throw err;
    });
    return this.#tables;
  }
}

const EVENTS = "journal_events";
const COLLISIONS = "journal_collisions";
const QUARANTINE = "journal_quarantine";
const MEASUREMENT = "document_typography_measured";

const COMMON_COLUMNS = `
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  event_id text NOT NULL,
  simulation_id text,
  sequence bigint,
  type text NOT NULL,
  occurred_at timestamptz NOT NULL,
  received_at timestamptz NOT NULL,
  environment text NOT NULL,
  commit_sha text NOT NULL,
  schema_version integer NOT NULL,
  is_test boolean,
  establishment_id text,
  service_id text,
  establishment_name text,
  service_name text,
  payload jsonb NOT NULL`;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS ${EVENTS} (${COMMON_COLUMNS}, UNIQUE (event_id))`,
  `CREATE INDEX IF NOT EXISTS ${EVENTS}_by_simulation ON ${EVENTS} (simulation_id, type)`,
  `CREATE TABLE IF NOT EXISTS ${COLLISIONS} (${COMMON_COLUMNS})`,
  `CREATE TABLE IF NOT EXISTS ${QUARANTINE} (${COMMON_COLUMNS}, reason text NOT NULL)`,
  ...[EVENTS, COLLISIONS, QUARANTINE].flatMap((table) => [
    `ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS establishment_name text`,
    `ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS service_name text`,
  ]),
];

async function createTables(sql: Sql): Promise<void> {
  for (const statement of SCHEMA) await sql.query(statement);
}

const STARTED_REACHING_P1 = `
  SELECT started.establishment_id,
         started.occurred_at AS started_at,
         min(p1.occurred_at) AS reached_p1_at
  FROM ${EVENTS} started
  JOIN ${EVENTS} p1
    ON p1.simulation_id = started.simulation_id
   AND p1.environment = started.environment
   AND p1.type = 'phase_entered'
   AND p1.payload->>'screen' = 'P1'
   AND p1.occurred_at >= started.occurred_at
  WHERE started.type = 'simulation_started'
    AND started.is_test = false
    AND started.environment = $1
    AND started.establishment_id = ANY($2::text[])
  GROUP BY started.id, started.establishment_id, started.occurred_at`;

type StartedRow = {
  establishment_id: string;
  started_at: Date | string;
  reached_p1_at: Date | string;
};

const COLUMNS = [
  "event_id",
  "simulation_id",
  "sequence",
  "type",
  "occurred_at",
  "received_at",
  "environment",
  "commit_sha",
  "schema_version",
  "is_test",
  "establishment_id",
  "service_id",
  "establishment_name",
  "service_name",
  "payload",
].join(", ");

function valuesOf(entry: JournalEntry): unknown[] {
  const { event, receivedAt, environment, commitSha, schemaVersion, names } =
    entry;
  const of: RattachementDuParcours = event.type === "alive" ? {} : event;
  return [
    event.event_id,
    event.simulation_id ?? null,
    event.sequence ?? null,
    event.type,
    event.occurred_at,
    receivedAt,
    environment,
    commitSha,
    schemaVersion,
    event.is_test ?? null,
    of.establishment_id ?? null,
    of.service_id ?? null,
    names.establishment ?? null,
    names.service ?? null,
    JSON.stringify(event),
  ];
}

function placeholders(values: unknown[]): string {
  return values.map((_, i) => `$${i + 1}`).join(", ");
}

const STORED =
  "id::text AS cursor, payload, received_at, environment, commit_sha, schema_version, establishment_name, service_name";

type StoredRow = {
  cursor: Cursor;
  payload: JournalEntry["event"];
  received_at: Date;
  environment: string;
  commit_sha: string;
  schema_version: number;
  establishment_name: string | null;
  service_name: string | null;
};

function entryOf(row: StoredRow): JournalEntry {
  return new JournalEntry(
    row.payload,
    row.received_at.toISOString(),
    row.environment,
    row.commit_sha,
    row.schema_version,
    namesOf(row),
  );
}

function namesOf(row: StoredRow): RattachementNames {
  const names: RattachementNames = {};
  if (row.establishment_name !== null) {
    names.establishment = row.establishment_name;
  }
  if (row.service_name !== null) names.service = row.service_name;
  return names;
}
