// Calcule les clics d’avis, les jalons affichés et les expositions par page à partir du journal de la cohorte.
import { jour } from "./cohorte.mjs";
import { avis, nombre, nommer, ratio } from "./etablissements-mesures.mjs";
import { entonnoir, evenementsOuverts } from "./produit-parcours.mjs";
import { typographie } from "./typographie.mjs";

export { jalonsProduit } from "./produit-parcours.mjs";

const colonnesArrets = [
  ["page", "Page ou question affichée", "dimension"],
  ["exposures", "Expositions", "metric"],
  ["stops", "Arrêts avant validation", "metric"],
  ["rate", "Taux d’arrêt", "metric"],
];

export function produit(cohorte, q, _cap, context = {}) {
  if (!cohorte.available) return restitution(null, [cohorte.reason]);
  if (["K10", "K11"].includes(q.block_id)) {
    const { data, warnings } = typographie(cohorte, q);
    return restitution(data, warnings);
  }
  const p0 = ["P07", "P09"].includes(q.block_id);
  const rows = cohorte.rows.filter((r) => {
    const stamp = p0 ? r.started : r.p1At;
    if (stamp == null) return false;
    const day = jour(stamp);
    return day >= cohorte.period.from && day <= cohorte.period.to;
  });
  if (q.block_id === "K09") return restitution(tableauAvis(rows, q));
  if (q.block_id === "P09") return arrets(rows, q, context.references);
  const { data, warnings } = entonnoir(rows, q);
  return restitution(data, warnings);
}

// ---- implémentation ----
function restitution(data, warnings = []) {
  return {
    data,
    quality: {
      status: data ? (warnings.length ? "partial" : "complete") : "unavailable",
      warnings,
    },
  };
}
function tableauAvis(rows, q) {
  const sommes = {
    R2: { exposes: 0, cliques: 0 },
    R3: { exposes: 0, cliques: 0 },
  };
  for (const row of rows) {
    const feedback = avis(row.events);
    for (const screen of ["R2", "R3"]) {
      sommes[screen].exposes += feedback[screen].exposes;
      sommes[screen].cliques += feedback[screen].cliques;
    }
  }
  const lignes = Object.entries(sommes).map(
    ([screen, { exposes, cliques }]) => ({
      row_id: screen,
      dimensions: [dimension("screen", screen, screen)],
      metrics: [
        nommer("exposures", "Affichages", nombre(exposes)),
        nommer("clicked", "Affichages cliqués", nombre(cliques)),
        nommer("rate", "Taux de clic", ratio(cliques, exposes)),
      ],
    }),
  );
  return tableau(
    [
      ["screen", "Page", "dimension"],
      ["exposures", "Affichages", "metric"],
      ["clicked", "Affichages cliqués", "metric"],
      ["rate", "Taux de clic", "metric"],
    ],
    lignes,
    q,
  );
}
function arrets(rows, q, references = {}) {
  const phase = q.local_filters?.phase ?? "all";
  const labels = new Map(
    (references.questions ?? []).map((r) => [r.id, r.label]),
  );
  const sorties = rows.filter(
    (r) => r.status === "pre_intent_exit" && !r.intent,
  ).length;
  const lignes = expositions(rows, phase, labels);
  const summary =
    phase === "all" || phase === "P0"
      ? [
          nommer(
            "pre_intent_exits",
            "Sorties confirmées avant le choix du besoin",
            nombre(sorties),
          ),
        ]
      : [];
  const data = tableau(colonnesArrets, lignes, q, summary);
  return restitution(data, [
    "Le journal mesure les expositions. La validation de la dernière page applicable ne peut pas être vérifiée pour ces versions. Les arrêts par page et leur taux sont indisponibles.",
  ]);
}
function expositions(rows, phase, labels) {
  const groupes = new Map();
  for (const row of rows) {
    for (const unite of unitesVues(row, labels)) {
      if (phase !== "all" && unite.phase !== phase) continue;
      if (!groupes.has(unite.id))
        groupes.set(unite.id, { ...unite, simulations: new Set() });
      groupes.get(unite.id).simulations.add(row.id);
    }
  }
  return [...groupes.values()].map(({ id, label, simulations }) => ({
    row_id: id,
    dimensions: [dimension("page", id, label)],
    metrics: [
      nommer("exposures", "Expositions", nombre(simulations.size)),
      nommer("stops", "Arrêts avant validation", inconnu("count")),
      nommer("rate", "Taux d’arrêt", inconnu("percent")),
    ],
  }));
}
function unitesVues(row, labels) {
  const unites = [{ id: "P0", phase: "P0", label: "P0 · Choix du besoin" }],
    visites = new Map();
  for (const e of evenementsOuverts(row.events)) {
    if (
      e.type !== "question_exposed" ||
      !["P1", "P2", "P3"].includes(e.screen) ||
      !e.page_id ||
      !e.question_id
    )
      continue;
    // Le producteur suffixe chaque identifiant de visite par l’identifiant de question.
    // Un format opaque inconnu permet encore de compter l’exposition à la page.
    const suffix = `:${e.question_id}`;
    const identifie =
      typeof e.exposure_id === "string" && e.exposure_id.endsWith(suffix);
    const visite = identifie ? e.exposure_id.slice(0, -suffix.length) : null;
    const cle = JSON.stringify([e.screen, e.page_id, visite]);
    if (!visites.has(cle))
      visites.set(cle, {
        phase: e.screen,
        page: e.page_id,
        identifie,
        questions: new Set(),
      });
    visites.get(cle).questions.add(e.question_id);
  }
  return unites.concat(
    [...visites.values()].map((v) => uniteVisite(v, labels)),
  );
}
function uniteVisite({ phase, page, questions, identifie }, labels) {
  const seule = identifie && questions.size === 1;
  const id = seule ? [...questions][0] : page;
  return {
    phase,
    id: JSON.stringify([phase, seule ? "question" : "page", id]),
    label: seule ? (labels.get(id) ?? id) : `${phase} · ${page}`,
  };
}
function tableau(spec, rows, q, summary = []) {
  const columns = spec.map(([key, label, type]) => ({
    key,
    label,
    type,
    sortable: true,
  }));

  const key =
      q.sort?.[0]?.key ?? (q.block_id === "P09" ? "exposures" : "screen"),
    descending =
      (q.sort?.[0]?.direction ?? (q.block_id === "P09" ? "desc" : "asc")) ===
      "desc";
  const value = (r) =>
    r.dimensions.find((d) => d.key === key)?.label ??
    r.metrics.find((m) => m.key === key)?.cell.value;
  rows.sort((a, b) => {
    const x = value(a),
      y = value(b);
    if (x == null || y == null)
      return x == null && y == null
        ? a.row_id.localeCompare(b.row_id, "fr")
        : Number(x == null) - Number(y == null);
    const cmp = typeof x === "string" ? x.localeCompare(y, "fr") : x - y;
    return (descending ? -cmp : cmp) || a.row_id.localeCompare(b.row_id, "fr");
  });
  return {
    kind: "table",
    columns,
    rows: rows.slice(0, q.local_filters?.top ?? rows.length),
    row_count: rows.length,
    next_cursor: null,
    summary,
  };
}
function dimension(key, id, label) {
  return { key, id, label, status: "available" };
}
function inconnu(unit) {
  return {
    status: "unavailable",
    unit,
    value: null,
    reason_code: "coverage_missing",
  };
}
