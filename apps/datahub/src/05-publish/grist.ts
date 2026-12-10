export type GristType = "Text" | "Int" | "Numeric";

export type ColumnSpec = { id: string; type: GristType };

export class GristDoc {
  readonly #base: string;
  readonly #apiKey: string;

  constructor(docUrl: string, apiKey: string) {
    this.#base = docUrl.replace(/\/$/, "");
    this.#apiKey = apiKey;
  }

  async ensureTable(table: string, columns: ColumnSpec[]): Promise<void> {
    const tables = await this.#get<{ tables?: { id: string }[] }>("/tables");
    const existe = (tables.tables ?? []).some((t) => t.id === table);
    if (!existe) {
      await this.#post("/tables", {
        tables: [{ id: table, columns: columns.map(colDef) }],
      });
      return;
    }
    const cols = await this.#get<{ columns?: { id: string }[] }>(
      `/tables/${table}/columns`,
    );
    const presentes = new Set((cols.columns ?? []).map((c) => c.id));
    const manquantes = columns.filter((c) => !presentes.has(c.id));
    if (manquantes.length > 0) {
      await this.#post(`/tables/${table}/columns`, {
        columns: manquantes.map(colDef),
      });
    }
  }

  async replaceAllDroppingRowIds(
    table: string,
    rows: Record<string, unknown>[],
  ): Promise<void> {
    const existants = await this.#get<{ records?: GristRecord[] }>(
      `/tables/${table}/records`,
    );
    const ids = (existants.records ?? []).map((r) => r.id);
    if (ids.length > 0) {
      await this.#post(`/tables/${table}/data/delete`, ids);
    }
    for (const lot of chunk(rows, 500)) {
      await this.#post(`/tables/${table}/records`, {
        records: lot.map((fields) => ({ fields })),
      });
    }
  }

  async #get<T>(path: string): Promise<T> {
    const res = await fetch(`${this.#base}${path}`, {
      headers: { Authorization: `Bearer ${this.#apiKey}` },
    });
    if (!res.ok)
      throw new Error(
        `Grist GET ${path} → HTTP ${res.status} ${await res.text()}`,
      );
    return res.json() as Promise<T>;
  }

  async #post(path: string, body: unknown): Promise<void> {
    const res = await fetch(`${this.#base}${path}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.#apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    if (!res.ok)
      throw new Error(
        `Grist POST ${path} → HTTP ${res.status} ${await res.text()}`,
      );
  }
}

export function coerce(value: string, type: GristType): string | number | null {
  if (type === "Text") return value;
  if (value.trim() === "") return null;
  return Number(value);
}

type GristRecord = { id: number };

function colDef(c: ColumnSpec) {
  return { id: c.id, fields: { label: c.id, type: c.type } };
}

function chunk<T>(items: T[], size: number): T[][] {
  const lots: T[][] = [];
  for (let i = 0; i < items.length; i += size)
    lots.push(items.slice(i, i + size));
  return lots;
}
