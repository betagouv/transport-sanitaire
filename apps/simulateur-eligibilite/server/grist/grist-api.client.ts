export type AccesGrist = { docUrl: string; cleApi: string };

export type GristRow = { id: number; fields: Record<string, unknown> };

export type GristFilter = Record<string, Array<string | number>>;

export class GristApiClient {
  readonly #base: string;
  readonly #apiKey: string;
  readonly #timeout: number;

  constructor(
    { docUrl, cleApi }: AccesGrist,
    { timeout = DELAI_MAXIMAL_D_UN_APPEL_EN_MS }: { timeout?: number } = {},
  ) {
    this.#base = docUrl.replace(/\/$/, "");
    this.#apiKey = cleApi;
    this.#timeout = timeout;
  }

  async rows(table: string, filter?: GristFilter): Promise<GristRow[]> {
    const query = filter
      ? `?filter=${encodeURIComponent(JSON.stringify(filter))}`
      : "";
    const body = await this.#request<{ records?: GristRow[] }>(
      `/tables/${table}/records${query}`,
    );
    return body.records ?? [];
  }

  async addRow(
    table: string,
    fields: Record<string, unknown>,
  ): Promise<number> {
    const body = await this.#request<{ records?: Array<{ id: number }> }>(
      `/tables/${table}/records`,
      { method: "POST", body: JSON.stringify({ records: [{ fields }] }) },
    );
    const id = body.records?.[0]?.id;
    if (id == null) throw new Error(`Grist ${table} POST : aucun id renvoyé`);
    return id;
  }

  async updateRows(table: string, rows: GristRow[]): Promise<void> {
    await this.#send(`/tables/${table}/records`, {
      method: "PATCH",
      body: JSON.stringify({ records: rows }),
    });
  }

  async #request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const response = await this.#send(path, init);
    return (await response.json()) as T;
  }

  async #send(path: string, init: RequestInit): Promise<Response> {
    const response = await fetch(`${this.#base}${path}`, {
      ...init,
      signal: AbortSignal.timeout(this.#timeout),
      headers: {
        Authorization: `Bearer ${this.#apiKey}`,
        "Content-Type": "application/json",
      },
    });
    if (!response.ok) {
      throw new Error(
        `Grist ${init.method ?? "GET"} ${path} → HTTP ${response.status}`,
      );
    }
    return response;
  }
}

export function cellText(value: unknown): string {
  return typeof value === "string"
    ? value.trim()
    : value == null
      ? ""
      : String(value);
}

const DELAI_MAXIMAL_D_UN_APPEL_EN_MS = 10_000;
