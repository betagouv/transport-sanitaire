const DUREE_DU_CACHE = 30 * 60000;
const DUREE_DU_CACHE_APRES_UN_ECHEC = 60000;
const DELAI_DE_LECTURE = 3000;

const absences = {
  sansJeton: "Le jeton de lecture du journal manque.",
  refusee: "La lecture des diffusions est refusée.",
  indisponible: "La liste des diffusions ne se lit pas.",
  inattendue: "La réponse des diffusions est inattendue.",
};

export class Diffusions {
  #joursDeDiffusion;

  constructor(diffusions) {
    this.#joursDeDiffusion = new Map(
      diffusions.map(({ establishment_id, date }) => [
        String(establishment_id),
        date,
      ]),
    );
  }

  deployesAu(jour) {
    return [...this.#joursDeDiffusion]
      .filter(([, diffusion]) => diffusion <= jour)
      .map(([etablissement]) => etablissement);
  }

  compteLe(etablissement, jour) {
    const diffusion = this.#joursDeDiffusion.get(String(etablissement));
    return diffusion !== undefined && diffusion <= jour;
  }

  dansLaSelection(
    { establishment_ids = [], service_keys = [], service_ids = [] } = {},
    services = [],
  ) {
    const choix = [
      [establishment_ids, establishment_ids],
      [service_keys, service_keys.flatMap(etablissementDuService)],
      [service_ids, etablissementsDesServices(service_ids, services)],
    ]
      .filter(([demandes]) => demandes.length)
      .map(([, etablissements]) => etablissements);
    return new Diffusions(
      [...this.#joursDeDiffusion]
        .filter(([etablissement]) =>
          choix.every((ids) => ids.includes(etablissement)),
        )
        .map(([establishment_id, date]) => ({ establishment_id, date })),
    );
  }
}

function etablissementsDesServices(service_ids, services) {
  return services
    .filter((service) => service_ids.includes(service.id))
    .map((service) => String(service.parent_id));
}

function etablissementDuService(cle) {
  try {
    return [String(JSON.parse(cle)[0])];
  } catch {
    return [];
  }
}

export class LecteurDesDiffusions {
  #token;
  #fetch;
  #cache = null;

  constructor(token, fetcher = fetch) {
    this.#token = token;
    this.#fetch = fetcher;
  }

  async lire() {
    if (!this.#token?.trim())
      return { diffusions: null, absence: absences.sansJeton };
    if (this.#cache?.enCours) return this.#cache.enCours;
    if (this.#cache?.expire > Date.now()) return this.#cache.resultat;
    this.#cache = { ...this.#cache, enCours: this.#charger() };
    return this.#cache.enCours;
  }

  #charger() {
    return this.#liste().then((resultat) => {
      this.#cache = {
        resultat,
        expire:
          Date.now() +
          (resultat.absence ? DUREE_DU_CACHE_APRES_UN_ECHEC : DUREE_DU_CACHE),
      };
      return resultat;
    });
  }

  async #liste() {
    const url = new URL(
      "/api/journal/v1/diffusions",
      "https://simulateur.transportsanitaire.beta.gouv.fr",
    );
    let response;
    try {
      response = await this.#fetch(url, {
        signal: AbortSignal.timeout(DELAI_DE_LECTURE),
        redirect: "error",
        headers: {
          Authorization: `Bearer ${this.#token}`,
          Accept: "application/json",
        },
      });
    } catch {
      return { diffusions: null, absence: absences.indisponible };
    }
    if (!response.ok)
      return {
        diffusions: null,
        absence:
          response.status === 401 ? absences.refusee : absences.indisponible,
      };
    const reponse = await response.json().catch(() => null);
    if (!validDiffusions(reponse))
      return { diffusions: null, absence: absences.inattendue };
    return { diffusions: new Diffusions(reponse.diffusions), absence: null };
  }
}

function validDiffusions(reponse) {
  return (
    reponse !== null &&
    typeof reponse === "object" &&
    Array.isArray(reponse.diffusions) &&
    reponse.diffusions.every(
      (diffusion) =>
        diffusion !== null &&
        typeof diffusion === "object" &&
        ["string", "number"].includes(typeof diffusion.establishment_id) &&
        String(diffusion.establishment_id).trim() !== "" &&
        dateValide(diffusion.date),
    )
  );
}

function dateValide(valeur) {
  return (
    typeof valeur === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(valeur) &&
    Number.isFinite(Date.parse(valeur)) &&
    new Date(valeur).toISOString().slice(0, 10) === valeur
  );
}
