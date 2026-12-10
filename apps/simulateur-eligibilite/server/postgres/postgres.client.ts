import pg from "pg";

export interface Sql {
  query<Row>(text: string, params?: unknown[]): Promise<{ rows: Row[] }>;
}

export class PostgresClient implements Sql {
  readonly #pool: pg.Pool;

  constructor(url: string) {
    this.#pool = new pg.Pool({ connectionString: withLibpqSslModes(url) });
    this.#pool.on("error", (err) => {
      console.error("[simulateur] connexion PostgreSQL perdue:", err);
    });
  }

  async query<Row>(text: string, params?: unknown[]) {
    const { rows } = await this.#pool.query(text, params);
    return { rows: rows as Row[] };
  }

  async close(): Promise<void> {
    await this.#pool.end();
  }
}

function withLibpqSslModes(url: string): string {
  const parsed = new URL(url);
  if (
    parsed.searchParams.has("sslmode") &&
    !parsed.searchParams.has("uselibpqcompat")
  ) {
    parsed.searchParams.set("uselibpqcompat", "true");
  }
  return parsed.toString();
}
