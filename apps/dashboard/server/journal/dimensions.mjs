// Construit les dimensions observées. Le référentiel public fournit des libellés
// actuels ; il ne renseigne ni un déploiement historique ni ses dates.
import { TYPOGRAPHIC_FIELDS } from "../../../simulateur-eligibilite/shared/analytics/typographic-fields.constants.ts";

const intentions = {
  eligibilite_seule: { id: "eligibility", label: "Vérifier une éligibilité" },
  eligibilite_et_prescription: {
    id: "eligibility_document",
    label: "Vérifier et prescrire si la situation le permet",
  },
};
const libellesQuestions = {
  "Q0.1": "Quel est votre besoin ?",
  "Q1.1": "Concernant son déplacement, le patient :",
  "Q1.2":
    "Quelles aides ou conditions particulières sont nécessaires pendant le transport ?",
  "Q1.3":
    "Avant d’établir le mode de transport adéquat, sélectionnez les éventuels cas particuliers concernant le patient.",
  "Q1.3.b":
    "Précisez le lien entre le transport et l'Affection Longue Durée (ALD) de votre patient",
  "Q1.4":
    "Le patient pouvant réaliser le trajet sans intervention d’un professionnel, merci de préciser sa préférence en matière de transport.",
  "Q2.1": "Quelle situation médicale ou quel événement motive ce déplacement ?",
  "Q2.2.1": "L’une de ces situations concerne-t-elle le transport du patient ?",
  "Q2.2.1.a":
    "Ce trajet correspond-il à une permission temporaire de sortie de l’hôpital ?",
  "Q2.2.1.b": "L’un de ces soins ou rendez-vous est-il concerné ?",
  "Q2.2.2":
    "La décision de l’Assurance Maladie pour cette Affection Longue Durée (ALD) prévoit-elle une prise en charge à 100 % des soins qui y sont liés ?",
  "Q2.2.3": "Le patient a-t-il moins de 18 ans ?",
  "Q2.2.4":
    "L’Assurance Maladie a-t-elle reconnu que ce patient a besoin de soins continus pendant plus de six mois ?",
  "Q2.2.5": "Sélectionnez la ou les adresses situées à l’étranger",
  "Q2.3.1": "Quelle distance sépare les lieux de départ et d’arrivée ?",
  "Q2.3.2":
    "Une partie du trajet se fera en avion ou en bateau de ligne régulière.",
  "Q2.3.3":
    "Pour le même traitement, prévoyez-vous de prescrire au moins 4 transports de plus de 50 km chacun sur une période de 2 mois ?",
  "Q2.3.4": "Ce transport est-il urgent ?",
  "Q2.5": "Quel type de déplacement le patient doit-il effectuer ?",
  "Q2.6":
    "Quelle situation précise et quelles exceptions s’appliquent à ce déplacement ?",
  "Q2.7": "Âge du patient pendant la période prescrite",
  "Q2.8":
    "Quelles sont les caractéristiques de la permission pour le patient de moins de 20 ans ?",
  "Q2.10":
    "Quelle convocation, quel avis d’audience ou quel appareillage motive ce trajet ?",
  "Q2.13":
    "Quel fait concernant les lieux du trajet est encore nécessaire à la décision ?",
  "Q2.14":
    "Quelles conditions du dispositif maternité éloignée ou de l’hébergement s’appliquent ?",
  "Q3.1": "Quel trajet cette prescription doit-elle couvrir ?",
  "Q3.2": "Quel est le lieu de départ et son adresse ?",
  "Q3.3": "Quel est le lieu d’arrivée et son adresse ?",
  "Q3.4.a":
    "Le transport à prescrire comprend-il un trajet vers un centre de référence pour une maladie rare ?",
  "Q3.5": "Quelle précision faut-il apporter sur l’urgence déjà attestée ?",
  "Q3.6":
    "Quelles dates et informations relatives aux accidents faut-il reporter ?",
  "Q3.7":
    "Un cas particulier d’exonération du ticket modérateur doit-il être reporté ?",
  "Q3.8":
    "Quelles informations faut-il reporter pour la maternité et l’hébergement ?",
  "Q2.1.f": "Chimiothérapie, radiothérapie, dialyse (choix 6)",
  "Q2.1.g": "Plus précisément ?",
  "Q2.1.h":
    "Cette séance en ville est-elle organisée dans le cadre du parcours de soins de l’enfant ?",
};

export async function dimensions(events, referentiel = null) {
  const { etablissements, services, versions, questions, intentionsRetenues } =
    recenser(events);
  const expEtabs = [...etablissements.values()],
    expServices = [...services.values()];
  if (referentiel && expEtabs.length)
    await referentiel.completer(expEtabs, expServices);
  return {
    establishments: expEtabs.sort(parLibelle),
    services: expServices.sort(parLibelle),
    versions: [...versions.values()].sort(parLibelle),
    intentions: [...intentionsRetenues].sort(parLibelle),
    questions: [...questions.values()]
      .map(({ versions, ...question }) => ({
        ...question,
        version_ids: [...versions].sort(),
      }))
      .sort((a, b) => a.id.localeCompare(b.id, "fr", { numeric: true })),
    document_fields: Object.entries(TYPOGRAPHIC_FIELDS).flatMap(
      ([support, ids]) =>
        ids.map((id) => ({
          id,
          code: id,
          parent_id: support,
          label: libelleChamp(id),
        })),
    ),
  };
}

// Au plus quatre lectures simultanées par catalogue, bornées par un seul délai.
// Une lecture défaillante laisse visibles les identifiants observés.
export class ReferentielLibelles {
  #fetch;
  #cache = new Map();
  constructor(fetcher = fetch) {
    this.#fetch = fetcher;
  }
  async completer(establishments, services) {
    const signal = AbortSignal.timeout(3000);
    const parEtablissement = Map.groupBy(services, (s) => s.parent_id);
    const listes = [
      ["/api/etablissements", establishments],
      ...[...parEtablissement].map(([id, rows]) => [
        `/api/services?${new URLSearchParams({ etabId: id })}`,
        rows,
      ]),
    ];
    // Les listes en cache peuvent immédiatement enrichir même la fin d'un grand catalogue.
    const manquantes = [];
    for (const [path, rows] of listes) {
      const entree = this.#cache.get(path);
      if (entree?.labels) appliquer(rows, entree.labels);
      if (!entree || entree.expire <= Date.now() || entree.pending)
        manquantes.push([path, rows]);
    }
    const liste = manquantes.values();
    const worker = async () => {
      for (const [path, rows] of liste) {
        if (signal.aborted) return;
        appliquer(rows, await this.#lire(path, signal));
      }
    };
    await Promise.all(
      Array.from({ length: Math.min(4, manquantes.length) }, worker),
    );
  }
  #lire(path, signal) {
    const entree = this.#cache.get(path) ?? { labels: new Map(), expire: 0 };
    if (entree.pending) return entree.pending;
    if (entree.expire > Date.now()) return entree.labels;
    if (!this.#cache.has(path) && this.#cache.size >= 256)
      this.#cache.delete(this.#cache.keys().next().value);
    this.#cache.set(path, entree);
    entree.pending = (async () => {
      try {
        entree.labels = await this.#charger(path, signal);
        entree.expire = Date.now() + 30 * 60000;
      } catch {
        entree.expire = Date.now() + 60000;
      } finally {
        entree.pending = null;
      }
      return entree.labels;
    })();
    return entree.pending;
  }
  async #charger(path, signal) {
    const url = new URL(
      path,
      "https://simulateur.transportsanitaire.beta.gouv.fr",
    );
    const response = await this.#fetch(url, {
      signal,
      redirect: "error",
      headers: { Accept: "application/json" },
    });
    if (!response.ok) throw Error("Référentiel indisponible");
    const valeurs = await response.json();
    if (!Array.isArray(valeurs)) throw Error("Référentiel inattendu");
    const labels = new Map();
    for (const row of valeurs)
      if (
        row?.id != null &&
        typeof row.libelle === "string" &&
        row.libelle.trim()
      )
        labels.set(String(row.id), row.libelle);
    return labels;
  }
}

// ---- implémentation ----
function libelleChamp(id) {
  const mots = id
    .slice(id.indexOf(".") + 1)
    .replaceAll("_", " ")
    .replace(/\b(rpps|nir|atmp)\b/g, (mot) => mot.toUpperCase());
  return mots.charAt(0).toUpperCase() + mots.slice(1);
}

// Le libellé est le dernier nom que le journal a gardé, sinon l’identifiant.
// Le référentiel le remplace ensuite par le nom du jour, s’il le connaît encore.
function rattacher(e, etablissements, services) {
  if (!e.establishment_id) return;
  const etab = etablissements.get(e.establishment_id);
  etablissements.set(e.establishment_id, {
    id: e.establishment_id,
    label: e.establishment_name ?? etab?.label ?? e.establishment_id,
  });
  if (e.service_id) {
    const cle = JSON.stringify([e.establishment_id, e.service_id]);
    services.set(cle, {
      id: e.service_id,
      label: e.service_name ?? services.get(cle)?.label ?? e.service_id,
      parent_id: e.establishment_id,
    });
  }
}
function releverQuestion(e, questions) {
  if (e.type !== "question_exposed" || !e.question_id) return;
  const id = e.question_id;
  if (!questions.has(id))
    questions.set(id, {
      id,
      code: id,
      label: Object.hasOwn(libellesQuestions, id) ? libellesQuestions[id] : id,
      phase: e.screen,
      versions: new Set(),
    });
  if (e.model_version) questions.get(id).versions.add(e.model_version);
}
function recenser(events) {
  const etablissements = new Map(),
    services = new Map(),
    versions = new Map(),
    questions = new Map(),
    debuts = new Set(),
    retenues = new Set(),
    avecIntention = new Set();
  for (const e of events) {
    if (e.is_test || e.contrat_incompatible || e.type === "alive") continue;
    rattacher(e, etablissements, services);
    releverQuestion(e, questions);
    if (e.model_version)
      versions.set(e.model_version, {
        id: e.model_version,
        label: e.model_version,
      });
    if (e.type === "simulation_started") debuts.add(e.simulation_id);
    if (e.type === "intent_selected" && Object.hasOwn(intentions, e.intent)) {
      retenues.add(intentions[e.intent]);
      avecIntention.add(e.simulation_id);
    }
  }
  if ([...debuts].some((id) => !avecIntention.has(id)))
    retenues.add({ id: "unknown", label: "Non renseignée" });
  return {
    etablissements,
    services,
    versions,
    questions,
    intentionsRetenues: retenues,
  };
}

function appliquer(rows, labels) {
  for (const row of rows) row.label = labels.get(row.id) ?? row.label;
}
function parLibelle(a, b) {
  return (
    a.label.localeCompare(b.label, "fr", { numeric: true }) ||
    a.id.localeCompare(b.id, "fr", { numeric: true })
  );
}
