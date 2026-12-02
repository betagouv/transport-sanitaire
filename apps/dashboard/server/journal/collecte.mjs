// Partage une lecture complète entre les visiteurs du dashboard. L’API du
// simulateur conserve l’historique ; le cache de lecture reste en mémoire.
import { validateAnalyticsEvent } from "../reference/contrat-analytics.mjs";

export class Collecte {
  #client;
  #environment;
  #reception = new Map();
  #cursor;
  #source;
  #pending;
  constructor(
    client,
    environment = "simulateur-transports-sanitaires-production",
  ) {
    this.#client = client;
    this.#environment = environment;
  }
  async actualiser() {
    this.#pending ??= this.#parcourir().finally(() => {
      this.#pending = null;
    });
    return this.#pending;
  }
  lire() {
    if (
      !this.#source ||
      Date.now() - Date.parse(this.#source.asOf) > 15 * 60000
    )
      throw new Error("Le journal attend une synchronisation complète.");
    return this.#source;
  }
  async #parcourir() {
    const nouveaux = new Map();
    let curseur = this.#cursor;
    for await (const page of this.#client.pages({ after: this.#cursor })) {
      for (const row of page.entries) {
        if (
          row.environment !== this.#environment ||
          this.#reception.has(row.event.event_id)
        )
          continue;
        nouveaux.set(row.event.event_id, lireEntree(row));
      }
      curseur = page.next ?? curseur;
    }
    for (const [id, event] of nouveaux) this.#reception.set(id, event);
    this.#cursor = curseur;
    this.#source = {
      events:
        nouveaux.size || !this.#source
          ? [...this.#reception.values()]
          : this.#source.events,
      asOf: new Date().toISOString(),
    };
  }
}

// ---- implémentation ----

function lireEntree({ event, received_at, schema_version }) {
  const date = { ...event, received_at };
  if (event.type === "alive") return date;
  if (schema_version === 4) {
    try {
      // Le contrat valide event.version. model_version sert au filtre produit.
      return validateAnalyticsEvent(date);
    } catch {
      // La cohorte reste identifiable même quand le contenu est hors contrat.
    }
  }
  return {
    contrat_incompatible: true,
    type: event.type,
    event_id: event.event_id,
    simulation_id: event.simulation_id,
    occurred_at: Number.isFinite(Date.parse(event.occurred_at))
      ? event.occurred_at
      : received_at,
    received_at,
    model_version: event.model_version,
    establishment_id: event.establishment_id,
    service_id: event.service_id,
    intent: event.intent,
    is_test: event.is_test === true,
  };
}
