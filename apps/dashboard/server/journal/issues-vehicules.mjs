import { favorable, mesuresDuCycle } from "../reference/calculs.mjs";
import { jourDeParis } from "./cohorte.mjs";
import { classe, retenu } from "./indicateurs.mjs";

import {
  couples,
  documents,
  issues,
  modes,
  motifsRenseignes,
} from "./references-issues-vehicules.mjs";

export { referencesIssuesVehicules } from "./references-issues-vehicules.mjs";

import {
  effectif,
  manquante,
  serie,
  tableau,
} from "./restitution-issues-vehicules.mjs";

const noteMotifs =
  "Certains résultats ne renseignent pas leurs motifs. Seuls les motifs observés sont comptés, sur la base de tous les résultats retenus.";
const labelsFiches = {
  ID09: "Fiches patient - Éligibilité",
  ID10: "Fiches patient - Non-éligibilité",
  ID11: "Fiches patient - Éligibilité et Non-éligibilité",
};

export function projectionIssuesVehicules(c, q, cap) {
  const { block_id: id } = cap;
  const filtres = q.local_filters ?? {};
  const lignes = c.rows
    .filter(
      (r) =>
        r.p1At != null &&
        jourDeParis(r.p1At) >= c.period.from &&
        jourDeParis(r.p1At) <= c.period.to,
    )
    .map((r) => ({
      r,
      date: jourDeParis(r.p1At),
      decision: retenu(r, "result_displayed", r.currentR2),
      document: retenu(r, "document_displayed", r.currentR3),
    }));
  const avertissements = new Set();
  const options = { c, q, cap, filtres, avertissements };
  const data =
    id === "ID07" || id === "ID08"
      ? motifs(lignes, options)
      : transports(lignes, options);
  return {
    data,
    quality: {
      status: avertissements.size ? "partial" : "complete",
      warnings: [...avertissements],
    },
  };
}

function selection(ids, valeur) {
  return !ids?.length || ids.includes(valeur);
}
function couplesSelectionnes({ c, filtres, cap, q }) {
  if (
    cap.block_id === "ID08" &&
    (sansFiltreMotif(filtres) ||
      (q.metric_ids?.length && !q.metric_ids.includes("presented_reason")))
  )
    return [];
  const paires = [];
  for (const [issue, codes] of couples(c.data)) {
    if (!selection(filtres.issue_ids, issue)) continue;
    for (const code of codes)
      if (selection(filtres.reason_ids, code))
        paires.push({
          issue,
          code,
          id: JSON.stringify([issue, code]),
          label: `${issue} · ${code}`,
        });
  }
  return paires;
}
function compterMotifs(records, unit, paires, { filtres, avertissements }) {
  const base = records
    .map((r) => r.decision)
    .filter((e) => e && selection(filtres.issue_ids, e.issue));
  const counts = new Map();
  for (const e of base) {
    const codes = motifsRenseignes(e);
    if (!codes) avertissements.add(noteMotifs);
    for (const m of new Set(codes ?? [])) {
      const k = JSON.stringify([e.issue, m]);
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
  }
  const cells = new Map();
  for (const { id } of paires)
    cells.set(id, effectif(counts.get(id) ?? 0, base.length, unit));
  return cells;
}
function motifs(lignes, options) {
  const paires = couplesSelectionnes(options);
  const compter = (records, unit) =>
    compterMotifs(records, unit, paires, options);
  if (options.cap.block_id === "ID07") {
    const ns = compter(lignes, "count"),
      parts = compter(lignes, "percent");
    const ordre = new Map();
    for (const { decision } of lignes) {
      if (!decision) continue;
      for (const code of motifsRenseignes(decision) ?? []) {
        const id = JSON.stringify([decision.issue, code]);
        if (!ordre.has(id)) ordre.set(id, ordre.size);
      }
    }
    paires.sort(
      (a, b) => (ordre.get(a.id) ?? Infinity) - (ordre.get(b.id) ?? Infinity),
    );
    return tableau(
      "issue",
      "Issue",
      "reason",
      "Motif ou situation",
      paires.map((p) => ({
        g: p.issue,
        k: p.code,
        count: ns.get(p.id),
        share: parts.get(p.id),
      })),
      options.q.sort,
    );
  }
  return serieDesMotifs(lignes, options, paires, compter);
}
function sansFiltreMotif(filtres) {
  return !filtres.issue_ids?.length && !filtres.reason_ids?.length;
}
function motifsConsolides(records, unit, avertissements) {
  const base = records.map((r) => r.decision).filter(Boolean);
  if (base.some((e) => !motifsRenseignes(e))) avertissements.add(noteMotifs);
  const n = base.filter((e) =>
    motifsRenseignes(e)?.some((code) => code !== "AUCUN_MOTIF_TRANSPORT"),
  ).length;
  return effectif(n, base.length, unit);
}
function compteFiches(records, fiches, unit, cells) {
  for (const id of fiches) {
    let n = 0,
      d = 0;
    for (const l of records) {
      const metrics = l.fiches[id].metrics;
      n += metrics.find((m) => m.key === "count").cell.value;
      d += metrics.find((m) => m.key === "denominator").cell.value;
    }
    cells.set(id, effectif(n, d, unit));
  }
  return cells;
}
function serieDesMotifs(lignes, options, paires, compter) {
  const { q, c } = options;
  const metrics = q.metric_ids?.length ? q.metric_ids : ["presented_reason"];
  const avecMotifs = metrics.includes("presented_reason");
  const consolide = avecMotifs && sansFiltreMotif(options.filtres);
  const groupes = consolide
    ? [{ id: "presented_reason", label: "Simulations avec motif" }]
    : paires;
  const fiches = metrics.filter((id) => Object.hasOwn(labelsFiches, id));
  const mesures = [
    ...(avecMotifs ? groupes : []),
    ...fiches.map((id) => ({
      id,
      label: `${labelsFiches[id]} · Impression ou téléchargement demandé`,
    })),
  ];
  if (fiches.length)
    for (const l of lignes) l.fiches = fichesSimulation(l.r, c.cycle);
  return serie(lignes, options, mesures, (records, unit) => {
    const cells = avecMotifs && !consolide ? compter(records, unit) : new Map();
    if (consolide)
      cells.set(
        "presented_reason",
        motifsConsolides(records, unit, options.avertissements),
      );
    return compteFiches(records, fiches, unit, cells);
  });
}
function fichesSimulation(parcours, cycle = {}) {
  return mesuresDuCycle([parcours], parcours.events, cycle, {
    cycle: true,
    sheet: true,
  }).data;
}
function supportDe(groupe, source) {
  if (source === "R3") return groupe;
  if (groupe === "ISSUE_PMT") return "S3138g";
  if (groupe === "ISSUE_S3141") return "S3141";
  if (groupe.startsWith("ISSUE_DAP_")) return "S3139h";
  return "AUCUN";
}
function applicable(support, mode) {
  if (support === "AUCUN") return false;
  if (mode === "Avion ou bateau seul" || mode === "Trajet mixte")
    return support === "S3139h";
  return true;
}
function transports(lignes, options) {
  const { cap, filtres } = options;
  const source =
    cap.block_id === "V08"
      ? "R2"
      : cap.block_id === "V09"
        ? "R3"
        : (filtres.transport_source ?? "R2");
  const r2 = source === "R2",
    champ = r2 ? "decision" : "document",
    cle = r2 ? "issue" : "support";
  const ventiler = (records) =>
    ventilation(records, { cap, r2, champ, cle, source, filtres });
  if (cap.block_id !== "V10")
    return tableauModes(lignes, {
      r2,
      cle,
      filtres,
      ventiler,
      sort: options.q.sort,
    });

  const ms = modes.map((id) => ({ id, label: `${source} · ${id}` }));
  return serie(lignes, options, ms, (records, unit) => {
    const lire = ventiler(records);
    return new Map(modes.map((m) => [m, lire(source, m, unit)]));
  });
}
function tableauModes(lignes, { r2, cle, filtres, ventiler, sort }) {
  const groupes = (r2 ? issues : documents).filter((g) =>
    selection(r2 ? filtres.issue_ids : filtres.document_ids, g),
  );
  const lire = ventiler(lignes);
  return tableau(
    cle,
    r2 ? "Issue" : "Document",
    "mode",
    "Mode de transport",
    groupes.flatMap((g) =>
      modes.map((k) => ({
        g,
        k,
        count: lire(g, k, "count"),
        share: lire(g, k, "percent"),
      })),
    ),
    sort,
  );
}
function ventilation(records, { cap, r2, champ, cle, source, filtres }) {
  const parGroupe = new Map(),
    bases = new Map();
  for (const l of records) {
    const e = l[champ];
    if (!e) continue;
    if (cap.block_id === "V10" && r2 && !favorable.has(e.issue)) continue;
    const group = cap.block_id === "V10" ? source : e[cle];
    if (!selection(r2 ? filtres.issue_ids : filtres.document_ids, e[cle]))
      continue;
    if (e.transport_composition === "not_applicable") continue;
    const k = JSON.stringify([group, classe(e)]);
    parGroupe.set(k, (parGroupe.get(k) ?? 0) + 1);
    bases.set(group, (bases.get(group) ?? 0) + 1);
  }
  return (group, k, unit) =>
    lireMode(group, k, unit, {
      parGroupe,
      bases,
      cap,
      source,
    });
}
function lireMode(group, k, unit, { parGroupe, bases, cap, source }) {
  const n = parGroupe.get(JSON.stringify([group, k])) ?? 0;
  if (cap.block_id !== "V10" && !n && !applicable(supportDe(group, source), k))
    return manquante(unit, "not_applicable", "mode_not_applicable");
  return effectif(n, bases.get(group) ?? 0, unit);
}
