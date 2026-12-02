// Projette les motifs présentés et les modes du R2 ou du document courants.
import { favorable, measures } from "../reference/calculs.mjs";
import { jour } from "./cohorte.mjs";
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
        jour(r.p1At) >= c.period.from &&
        jour(r.p1At) <= c.period.to,
    )
    .map((r) => ({
      r,
      date: jour(r.p1At),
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

// ---- implémentation ----
function selection(ids, valeur) {
  return !ids?.length || ids.includes(valeur);
}
function couplesSelectionnes(c, filtres) {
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
  const inconnues = new Set(),
    counts = new Map();
  for (const e of base) {
    const codes = motifsRenseignes(e);
    if (!codes) {
      inconnues.add(e.issue);
      continue;
    }
    for (const m of new Set(codes)) {
      const k = JSON.stringify([e.issue, m]);
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
  }
  const cells = new Map();
  for (const { id, issue } of paires) {
    if (inconnues.has(issue)) {
      avertissements.add(
        "Des R2 retenus ne renseignent pas leurs motifs. Les effectifs et les parts des motifs concernés sont indisponibles.",
      );
      cells.set(id, manquante(unit, "unavailable", "reason_codes_missing"));
    } else cells.set(id, effectif(counts.get(id) ?? 0, base.length, unit));
  }
  return cells;
}
function motifs(lignes, options) {
  const paires = couplesSelectionnes(options.c, options.filtres);
  const compter = (records, unit) =>
    compterMotifs(records, unit, paires, options);
  if (options.cap.block_id === "ID07") {
    const ns = compter(lignes, "count"),
      parts = compter(lignes, "percent");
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
    );
  }
  return serieDesMotifs(lignes, options, paires, compter);
}
function sansFiltreMotif(filtres) {
  return !filtres.issue_ids?.length && !filtres.reason_ids?.length;
}
function motifsConsolides(records, unit, avertissements) {
  const base = records.map((r) => r.decision).filter(Boolean);
  if (base.some((e) => !motifsRenseignes(e))) {
    avertissements.add(
      "Des R2 retenus ne renseignent pas leurs motifs. Le nombre de simulations avec motif est indisponible.",
    );
    return manquante(unit, "unavailable", "reason_codes_missing");
  }
  const n = base.filter((e) =>
    e.reason_codes.some((code) => code !== "AUCUN_MOTIF_TRANSPORT"),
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
    for (const l of lignes) l.fiches = fichesSimulation(l, c.asOf);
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
function fichesSimulation(l, asOf) {
  return measures(l.r.events, {
    asOf,
    from: l.date,
    to: l.date,
    coverage: { cycle: true, sheet: true },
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
  const { cap, filtres, avertissements } = options;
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
    ventilation(records, { cap, r2, champ, cle, source, avertissements });
  if (cap.block_id !== "V10")
    return tableauModes(lignes, { r2, cle, filtres, ventiler });

  const ms = modes.map((id) => ({ id, label: `${source} · ${id}` }));
  return serie(lignes, options, ms, (records, unit) => {
    const lire = ventiler(records);
    return new Map(modes.map((m) => [m, lire(source, m, unit)]));
  });
}
function tableauModes(lignes, { r2, cle, filtres, ventiler }) {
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
  );
}
function ventilation(records, { cap, r2, champ, cle, source, avertissements }) {
  const parGroupe = new Map(),
    bases = new Map(),
    inconnus = new Set();
  for (const l of records) {
    const e = l[champ];
    if (!e) continue;
    if (cap.block_id === "V10" && r2 && !favorable.has(e.issue)) continue;
    const group = cap.block_id === "V10" ? source : e[cle];
    if (!e.transport_composition) {
      inconnus.add(group);
      continue;
    }
    if (e.transport_composition === "not_applicable") continue;
    const k = JSON.stringify([group, classe(e)]);
    parGroupe.set(k, (parGroupe.get(k) ?? 0) + 1);
    bases.set(group, (bases.get(group) ?? 0) + 1);
  }
  return (group, k, unit) =>
    lireMode(group, k, unit, {
      parGroupe,
      bases,
      inconnus,
      cap,
      source,
      avertissements,
    });
}
function lireMode(
  group,
  k,
  unit,
  { parGroupe, bases, inconnus, cap, source, avertissements },
) {
  if (inconnus.has(group)) {
    avertissements.add(
      "La composition du transport manque sur un résultat retenu. Sa répartition est indisponible.",
    );
    return manquante(unit, "unavailable", "composition_missing");
  }
  const n = parGroupe.get(JSON.stringify([group, k])) ?? 0;
  if (cap.block_id !== "V10" && !n && !applicable(supportDe(group, source), k))
    return manquante(unit, "not_applicable", "mode_not_applicable");
  return effectif(n, bases.get(group) ?? 0, unit);
}
