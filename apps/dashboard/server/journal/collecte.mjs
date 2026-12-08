// Partage une lecture complète entre les visiteurs du dashboard. L’API du
// simulateur conserve l’historique ; le cache de lecture reste en mémoire.
// Chaque événement garde le nom que le journal donne à son établissement et à
// son service : il sert quand le référentiel ne les connaît plus.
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

// Les versions de nos colonnes que le lecteur sait valider : la 4 du contrat
// 10.2.2 et la 5 du contrat 10.2.3.
const SCHEMAS_LUS = [4, 5];

function lireEntree(entree) {
  const { event, received_at, schema_version } = entree;
  const date = { ...event, received_at };
  if (event.type === "alive") return date;
  if (SCHEMAS_LUS.includes(schema_version)) {
    try {
      // Le contrat valide event.version. model_version sert au filtre produit.
      // Les noms s’ajoutent après : le contrat ne les porte pas.
      return { ...validateAnalyticsEvent(date), ...nomsDe(entree) };
    } catch {
      // La cohorte reste identifiable même quand le contenu est hors contrat.
    }
  }
  return {
    contrat_incompatible: true,
    // Un rang reconnu reste utilisable pour vérifier la continuité du journal.
    ...(SCHEMAS_LUS.includes(schema_version) &&
      ["10.2.2", "10.2.3"].includes(event.version) &&
      Number.isFinite(Date.parse(event.occurred_at)) && {
        sequence: event.sequence,
      }),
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
    ...nomsDe(entree),
  };
}
function nomsDe({ establishment_name, service_name }) {
  return {
    ...(typeof establishment_name === "string" && { establishment_name }),
    ...(typeof service_name === "string" && { service_name }),
  };
}
