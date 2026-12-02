// Lit côté serveur les pages du journal du simulateur dans leur ordre d'arrivée.
// Le consommateur traite une page avant de demander la suivante.
export class JournalClient {
  #token;
  #fetch;

  constructor(token, fetchPage = fetch) {
    if (!token?.trim()) throw new Error("JOURNAL_READ_TOKEN manque.");
    this.#token = token;
    this.#fetch = fetchPage;
  }

  async *pages({ after, limit = 1000, signal } = {}) {
    if (!Number.isInteger(limit) || limit < 1 || limit > 1000) {
      throw new Error("La taille de page doit être comprise entre 1 et 1000.");
    }
    const seen = new Set(after === undefined ? [] : [after]);
    let cursor = after;
    for (;;) {
      const page = await this.#page(cursor, limit, signal);
      if (page.next !== null && seen.has(page.next)) {
        throw new Error("Le journal a répété son curseur.");
      }
      yield page;
      if (page.next === null) return;
      seen.add(page.next);
      cursor = page.next;
    }
  }

  async #page(cursor, limit, signal) {
    const url = new URL(
      "https://simulateur.transportsanitaire.beta.gouv.fr/api/journal/v1/events",
    );
    url.searchParams.set("limit", String(limit));
    if (cursor !== undefined) url.searchParams.set("after", cursor);
    const timeout = AbortSignal.timeout(20000);
    const response = await this.#fetch(url, {
      headers: {
        Authorization: `Bearer ${this.#token}`,
        Accept: "application/json",
      },
      redirect: "error",
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    if (!response.ok)
      throw new Error(
        `Lecture du journal refusée ou indisponible (HTTP ${response.status}).`,
      );
    const page = await response.json();
    if (!validPage(page))
      throw new Error("Format de page du journal inattendu.");
    return page;
  }
}

// ---- implémentation ----

function validPage(page) {
  return (
    page !== null &&
    typeof page === "object" &&
    Array.isArray(page.entries) &&
    (page.next === null ||
      (typeof page.next === "string" && page.next.length > 0)) &&
    page.entries.every(validEntry)
  );
}

function validEntry(entry) {
  return (
    entry !== null &&
    typeof entry === "object" &&
    typeof entry.received_at === "string" &&
    Number.isFinite(Date.parse(entry.received_at)) &&
    typeof entry.environment === "string" &&
    typeof entry.commit_sha === "string" &&
    Number.isSafeInteger(entry.schema_version) &&
    typeof entry.event?.event_id === "string" &&
    typeof entry.event.type === "string"
  );
}
