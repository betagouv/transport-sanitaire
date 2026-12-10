import { grouperParcours, jourDeParis } from "../journal/cohorte.mjs";
import { reduceLifecycle } from "../journal/cycle.mjs";
import { JournalClient } from "../journal/journal-client.mjs";
import { validateAnalyticsEvent } from "../reference/contrat-analytics.mjs";

const ENVIRONNEMENT = "simulateur-transports-sanitaires-production";
const HEURE_EN_MS = 3600000;
const SEUILS = [10, 15, 30];

export function comparerLesSeuils(entrees, { asOf } = {}) {
  const at = Date.parse(asOf);
  if (!Number.isFinite(at)) {
    throw Error("Date d’arrêt explicite requise (asOf).");
  }
  const lu = lireLeJournal(entrees, at);
  const evenements = lu.parcours.flat();
  const instant = new Date(at).toISOString();
  const calculs = new Map(
    SEUILS.map((seuil) => [
      seuil,
      reduceLifecycle(evenements, { now: instant, regle: reglePour(seuil) })
        .rows,
    ]),
  );
  const reference = calculs.get(10);
  const qualifies = reference.filter((row) => !row.uncertain);
  return {
    as_of: instant,
    recul: mesurerLeRecul(evenements, at),
    couverture: {
      ...mesurerLaCouverture(lu.signes, evenements, at),
      parcours_incomplets: lu.parcoursIncomplets,
      evenements_hors_contrat: lu.horsContrat,
      parcours_non_qualifies: reference.length - qualifies.length,
    },
    pauses_reprises: compterLesPauses(qualifies),
    seuils: SEUILS.map((seuil) => agreger(calculs.get(seuil), seuil)),
  };
}

function lireLeJournal(entrees, at) {
  const vus = new Set();
  const evenements = [];
  const signes = [];
  let horsContrat = 0;
  for (const entree of entrees) {
    if (entree.environment !== ENVIRONNEMENT) continue;
    const evenement = { ...entree.event };
    if (typeof entree.received_at === "string") {
      evenement.received_at = entree.received_at;
    }
    if (!dansLaFenetre(evenement, at) || vus.has(evenement.event_id)) continue;
    vus.add(evenement.event_id);
    if (evenement.type === "alive") {
      signes.push(evenement);
      continue;
    }
    if (evenement.is_test === true) continue;
    try {
      evenements.push(validateAnalyticsEvent(evenement));
    } catch {
      horsContrat++;
    }
  }
  const groupes = grouperParcours(evenements);
  const parcours = [...groupes.values()].filter(parcoursExploitable);
  return {
    signes,
    parcours,
    parcoursIncomplets: groupes.size - parcours.length,
    horsContrat,
  };
}

function dansLaFenetre(evenement, at) {
  const occurrence = Date.parse(evenement.occurred_at);
  if (!Number.isFinite(occurrence) || occurrence > at) return false;
  const reception = Date.parse(evenement.received_at);
  return !Number.isFinite(reception) || reception <= at;
}

function parcoursExploitable(journal) {
  if (journal.some(({ sequence }) => !Number.isSafeInteger(sequence))) {
    return false;
  }
  const rangs = new Set(journal.map(({ sequence }) => sequence));
  if (rangs.size !== journal.length) return false;
  const depart = journal.find(({ sequence }) => sequence === 1);
  return (
    depart?.type === "simulation_started" && rangs.size === Math.max(...rangs)
  );
}

function mesurerLeRecul(evenements, at) {
  const instants = evenements.map(({ occurred_at }) => Date.parse(occurred_at));
  const debut = instants.length ? Math.min(...instants) : null;
  if (debut === null || !Number.isFinite(debut)) {
    return { debut: null, fin: new Date(at).toISOString(), jours: 0 };
  }
  return {
    debut: new Date(debut).toISOString(),
    fin: new Date(at).toISOString(),
    jours: joursEntre(debut, at),
  };
}

function joursEntre(debut, fin) {
  const premier = Date.parse(`${jourDeParis(debut)}T00:00:00Z`);
  const dernier = Date.parse(`${jourDeParis(fin)}T00:00:00Z`);
  return Math.round((dernier - premier) / 86400000) + 1;
}

function mesurerLaCouverture(signes, evenements, at) {
  const instants = evenements.map(({ occurred_at }) => Date.parse(occurred_at));
  const debut = instants.length ? Math.min(...instants) : null;
  if (debut === null || !Number.isFinite(debut)) {
    return { heures_attendues: 0, heures_signalees: 0, jours_sans_signal: [] };
  }
  const signalees = new Set(
    signes
      .map(({ occurred_at }) => Date.parse(occurred_at))
      .filter((instant) => Number.isFinite(instant) && instant <= at)
      .map((instant) => Math.floor(instant / HEURE_EN_MS)),
  );
  const premiere = Math.floor(debut / HEURE_EN_MS);
  const derniere = Math.floor(at / HEURE_EN_MS) - 1;
  return {
    heures_attendues: Math.max(0, derniere - premiere + 1),
    heures_signalees: [...signalees].filter(
      (heure) => heure >= premiere && heure <= derniere,
    ).length,
    jours_sans_signal: joursSansSignal(signalees, debut, at),
  };
}

function joursSansSignal(signalees, debut, at) {
  const datesSignalees = new Set(
    [...signalees].map((heure) => jourDeParis(heure * HEURE_EN_MS)),
  );
  const jours = [];
  const dernier = jourDeParis(at);
  let jour = jourDeParis(debut);
  while (jour <= dernier) {
    if (!datesSignalees.has(jour)) jours.push(jour);
    jour = jourDeParis(Date.parse(`${jour}T12:00:00Z`) + 86400000);
  }
  return jours;
}

function compterLesPauses(rows) {
  const pauses = rows
    .flatMap(({ history }) => history)
    .filter(
      ({ reason, resumedAt }) => reason === "inactivity" && resumedAt !== null,
    )
    .map(({ lastActivity, resumedAt }) => (resumedAt - lastActivity) / 60000);
  return {
    de_10_a_moins_de_15: pauses.filter(
      (minutes) => minutes >= 10 && minutes < 15,
    ).length,
    de_15_a_moins_de_30: pauses.filter(
      (minutes) => minutes >= 15 && minutes < 30,
    ).length,
  };
}

function agreger(rows, seuil) {
  const qualifies = rows.filter((row) => !row.uncertain);
  const closes = qualifies.filter(aEteCloseSansSucces);
  const reprises = closes.filter(aEteReprise);
  return {
    seuil_minutes: seuil,
    closes_pour_inactivite: closes.length,
    reprises: reprises.length,
    part_reprises_pourcent: closes.length
      ? arrondir((100 * reprises.length) / closes.length)
      : null,
    encore_en_cours: qualifies.filter(({ status }) => status === "in_progress")
      .length,
  };
}

function aEteCloseSansSucces({ closed, history, status }) {
  const archivee = history.some(
    ({ reason, unfinished }) => reason === "inactivity" && unfinished,
  );
  return archivee || (closed?.reason === "inactivity" && status !== "success");
}

function aEteReprise({ history }) {
  return history.some(
    ({ reason, resumedAt, unfinished }) =>
      reason === "inactivity" && unfinished && resumedAt !== null,
  );
}

function arrondir(nombre) {
  return Math.round(nombre * 10) / 10;
}

function reglePour(seuil) {
  return { id: "R12/comparaison", seuil_minutes: seuil };
}

async function principale() {
  const asOf = lireAsOf(process.argv.slice(2));
  const client = new JournalClient(process.env.JOURNAL_READ_TOKEN);
  const entrees = [];
  for await (const { entries } of client.pages({ limit: 1000 })) {
    entrees.push(...entries);
  }
  const resultat = comparerLesSeuils(entrees, { asOf });
  process.stdout.write(`${JSON.stringify(resultat, null, 2)}\n`);
}

function lireAsOf(args) {
  const index = args.indexOf("--as-of");
  if (index === -1) return new Date().toISOString();
  const valeur = args[index + 1];
  if (!valeur || !Number.isFinite(Date.parse(valeur))) {
    throw Error("--as-of attend une date ISO 8601.");
  }
  return new Date(Date.parse(valeur)).toISOString();
}

if (import.meta.main) {
  principale().catch((error) => {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  });
}
