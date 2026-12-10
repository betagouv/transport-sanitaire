import { validateAnalyticsEvent } from "../reference/contrat-analytics.mjs";
import regleR12 from "./regle-r12.json" with { type: "json" };
import { seuilDeRegle } from "./regle-r12.mjs";

const VERSION_DU_CYCLE = "10.2.3";
const ACTIVITES = new Set([
  "simulation_started",
  "intent_selected",
  "phase_entered",
  "question_exposed",
  "question_interacted",
  "question_validated",
  "result_displayed",
  "document_displayed",
  "document_print_requested",
  "document_download_requested",
  "feedback_clicked",
  "simulation_resumed",
  "navigation_clicked",
  "page_validated",
  "button_clicked",
]);

export function reduceLifecycle(
  events,
  { now, regle = regleR12, includeTests = false } = {},
) {
  const at = Date.parse(now);
  const seuil = seuilDeRegle(regle);
  if (!Number.isFinite(at) || seuil === null) {
    throw Error("Horloge et règle explicites requises");
  }
  const { evenements, doublons } = dedoublonner(events);
  const sessions = new Map();
  for (const e of ordonner(evenements)) {
    if (!visible(e, at, includeTests)) continue;
    const session = sessionDe(sessions, e.simulation_id);
    if (session.closed && session.closed.reason !== "inactivity") continue;
    const t = Date.parse(e.occurred_at);
    fermerPourInactivite(session, t, seuil);
    appliquer(session, e, t);
  }
  const rows = [...sessions.values()].map((s) => ligne(s, at, seuil));
  return resumer({ rows, regle, seuil, doublons });
}

function dedoublonner(events) {
  const uniques = new Map();
  let doublons = 0;
  for (const e of events) {
    validateAnalyticsEvent(e);
    const canonique = canoniqueDe(e);
    const connu = uniques.get(e.event_id);
    if (connu) {
      if (connu.canonique !== canonique) throw Error("Collision événement");
      doublons++;
      continue;
    }
    uniques.set(e.event_id, { e, canonique });
  }
  return {
    evenements: [...uniques.values()].map(({ e }) => e),
    doublons,
  };
}

function canoniqueDe(e) {
  const sansReception = Object.entries(e).filter(
    ([cle]) => cle !== "received_at",
  );
  const triees = sansReception.sort(([a], [b]) => a.localeCompare(b));
  return JSON.stringify(Object.fromEntries(triees));
}

function ordonner(events) {
  return [...events].sort(comparerParDate);
}

function comparerParDate(a, b) {
  return (
    Date.parse(a.occurred_at) - Date.parse(b.occurred_at) ||
    (a.sequence ?? 0) - (b.sequence ?? 0)
  );
}

function visible(e, at, includeTests) {
  if (e.is_test && !includeTests) return false;
  return Date.parse(e.occurred_at) <= at;
}

function sessionDe(sessions, id) {
  const connue = sessions.get(id);
  if (connue) return connue;
  const session = {
    id,
    history: [],
    pages: {},
    exposures: {},
    firstR2: null,
    firstR3: null,
    currentR2: null,
    currentR3: null,
    documentRevision: null,
    p1At: null,
    milestones: {},
    lastActivity: null,
    closed: null,
    uncertain: false,
  };
  sessions.set(id, session);
  return session;
}

function fermerPourInactivite(s, t, seuil) {
  if (s.closed || s.lastActivity === null) return;
  if (t <= s.lastActivity + seuil) return;
  s.closed = { at: s.lastActivity + seuil, reason: "inactivity" };
}

function appliquer(s, e, t) {
  const geste = ACTIVITES.has(e.type) && e.activity_origin === "user";
  if (geste && s.closed?.reason === "inactivity" && t > s.closed.at) {
    archiver(s, t);
  }
  if (geste && !s.closed) s.lastActivity = Math.max(s.lastActivity ?? t, t);
  if (e.type === "simulation_closed") clore(s, e, t);
  suivreLeParcours(s, e, t);
}

function archiver(s, resumedAt) {
  s.history.push({
    at: s.closed.at,
    reason: s.closed.reason,
    lastActivity: s.lastActivity,
    resumedAt,
    unfinished: !aReussi(s),
  });
  s.closed = null;
}

function clore(s, e, t) {
  const reason = e.closure_reason || "explicit_end";
  if (s.closed?.reason === "inactivity" && reason !== "inactivity") {
    archiver(s, null);
  }
  s.closed = { at: t, reason };
}

function suivreLeParcours(s, e, t) {
  suivreLaPhase(s, e, t);
  suivreLesQuestions(s, e, t);
  suivreLesResultats(s, e, t);
}

function suivreLaPhase(s, e, t) {
  if (e.type === "simulation_started") {
    s.started ??= t;
    s.version = e.version;
    s.pages.P0 = { visible: true, validated: false, time: t };
  }
  if (e.type === "phase_entered" && e.screen === "P1") {
    s.p1At ??= t;
    if (s.pages.P0) s.pages.P0.validated = true;
  }
  if (e.type === "phase_boundary_displayed") {
    s.milestones[`${e.screen}_${e.boundary}`] ??= t;
  }
  if (e.type === "intent_selected") s.intent ??= e.intent;
}

function suivreLesQuestions(s, e, t) {
  if (e.type === "question_exposed") {
    s.exposures[e.exposure_id] = {
      page: e.page_id,
      question: e.question_id,
      visible: true,
      validated: false,
      time: t,
    };
    s.pages[e.page_id] = { visible: true, validated: false, time: t };
  }
  if (e.type === "question_hidden" && s.exposures[e.exposure_id]) {
    s.exposures[e.exposure_id].visible = false;
    const page = s.exposures[e.exposure_id].page;
    const encoreVisible = Object.values(s.exposures).some(
      (x) => x.page === page && x.visible,
    );
    if (!encoreVisible) s.pages[page].visible = false;
  }
  if (e.type === "question_validated" && s.exposures[e.exposure_id]) {
    s.exposures[e.exposure_id].validated = true;
  }
  if (e.type === "page_validated" && s.pages[e.page_id]) {
    s.pages[e.page_id].validated = true;
  }
}

function suivreLesResultats(s, e, t) {
  if (e.type === "result_displayed") {
    s.firstR2 ??= t;
    if (s.currentR2?.revision !== e.revision) {
      s.currentR3 = null;
      s.documentRevision = null;
    }
    s.currentR2 = { revision: e.revision, canComplete: e.can_complete };
  }
  if (e.type === "result_invalidated" && s.currentR2?.revision === e.revision) {
    s.currentR2 = null;
    s.currentR3 = null;
    s.documentRevision = null;
  }
  suivreLeDocument(s, e, t);
}

function suivreLeDocument(s, e, t) {
  if (
    e.type === "document_invalidated" &&
    s.currentR2?.revision === e.revision
  ) {
    s.documentRevision = e.document_revision;
    s.currentR3 = null;
  }
  const courant =
    e.type === "document_displayed" &&
    s.currentR2?.revision === e.revision &&
    s.currentR2.canComplete &&
    (!s.documentRevision || s.documentRevision === e.document_revision);
  if (courant) {
    s.documentRevision = e.document_revision;
    s.firstR3 ??= t;
    s.currentR3 = {
      revision: e.revision,
      documentRevision: e.document_revision,
      document: e.document_id,
      support: e.support,
    };
  }
  if (e.type === "document_generation_failed") {
    s.generationErrors = (s.generationErrors ?? 0) + 1;
  }
}

function ligne(s, at, seuil) {
  s.uncertain = s.started === undefined || (s.p1At !== null && !s.intent);
  if (!s.closed && s.lastActivity !== null && at - s.lastActivity >= seuil) {
    s.closed = { at: s.lastActivity + seuil, reason: "inactivity" };
  }
  const status = statut(s);
  return { ...s, status, p09Page: pageDArret(s, status) };
}

function statut(s) {
  if (s.uncertain) return "uncertain";
  if (aReussi(s)) return "success";
  if (!s.closed) return "in_progress";
  return s.p1At === null ? "pre_intent_exit" : "abandoned";
}

function aReussi(s) {
  if (s.intent === "eligibilite_seule") return s.firstR2 !== null;
  if (s.intent !== "eligibilite_et_prescription") return false;
  if (!s.currentR2) return false;
  if (!s.currentR2.canComplete) return true;
  return s.currentR3?.revision === s.currentR2.revision;
}

function pageDArret(s, status) {
  if (!["abandoned", "pre_intent_exit"].includes(status)) return null;
  const pages = Object.entries(s.pages).filter(
    ([, page]) => page.visible && !page.validated,
  );
  pages.sort((a, b) => b[1].time - a[1].time);
  return pages[0]?.[0] ?? null;
}

function resumer({ rows, regle, seuil, doublons }) {
  const compter = (predicat) => rows.filter(predicat).length;
  return {
    version: VERSION_DU_CYCLE,
    regle: { id: regle.id, seuil_minutes: regle.seuil_minutes },
    inactivityMs: seuil,
    rows,
    duplicatesRemoved: doublons,
    started: compter((s) => s.started !== undefined),
    eligibilityReached: compter((s) => s.firstR2 !== null),
    successful: compter((s) => s.status === "success"),
    abandoned: compter((s) => s.status === "abandoned"),
    inProgress: compter((s) => s.status === "in_progress"),
    uncertain: compter((s) => s.uncertain),
    stops: compterLesArrets(rows),
  };
}

function compterLesArrets(rows) {
  const stops = {};
  for (const s of rows) {
    if (s.p09Page) stops[s.p09Page] = (stops[s.p09Page] ?? 0) + 1;
  }
  return stops;
}
