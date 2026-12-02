// K10 et K11 relient les mesures du PDF à une demande d'impression observée.
import { jour } from "./cohorte.mjs";
import { cellule } from "./indicateurs.mjs";

const classes = [
  ["gte_9", "9 pt ou plus"],
  ["gte_8_lt_9", "De 8 à moins de 9 pt"],
  ["gte_7_lt_8", "De 7 à moins de 8 pt"],
  ["lt_7", "Moins de 7 pt"],
];
const colonnes = [
  ["document", "Document", "dimension"],
  ["field", "Champ", "dimension"],
  ["font_size_pt", "Taille typo", "metric"],
  ["count", "Nb. de cas", "metric"],
].map(([key, label, type]) => ({ key, label, type, sortable: true }));

export function typographie(c, q) {
  if (!c.available) return { data: null, warnings: [c.reason] };
  const filtres = q.local_filters ?? {};
  const documents = [];
  for (const row of c.rows) {
    if (row.p1At == null) continue;
    const date = jour(row.p1At);
    if (date < c.period.from || date > c.period.to) continue;
    for (const doc of imprimes(row.events)) {
      if (
        !filtres.document_ids?.length ||
        filtres.document_ids.includes(doc.support)
      )
        documents.push(doc);
    }
  }
  const { summary, warnings } = couverture(documents);
  const data =
    q.block_id === "K10"
      ? repartition(documents)
      : tableau(documents, filtres, q.sort);
  return { data: { ...data, summary }, warnings };
}

// ---- implémentation ----

function imprimes(events) {
  const demandes = new Map(),
    mesures = new Map();
  const etat = {
    resultat: null,
    attendu: null,
    document: null,
    expositions: new Set(),
  };
  const ordre = events.toSorted(
    (a, b) =>
      Date.parse(a.occurred_at) - Date.parse(b.occurred_at) ||
      a.sequence - b.sequence,
  );
  for (const e of ordre) {
    if (e.type === "simulation_closed" && e.closure_reason !== "inactivity")
      break;
    actualiserDocument(etat, e);
    const d = etat.document;
    if (
      !d ||
      e.revision !== d.revision ||
      e.document_revision !== d.document_revision ||
      e.document_id !== d.document_id
    )
      continue;
    observer(etat.expositions, mesures, demandes, d, e);
  }
  return demandes.values();
}

function observer(expositions, mesures, demandes, d, e) {
  if (
    e.type === "document_typography_measured" &&
    e.support === d.support &&
    !mesures.has(d.document_id)
  )
    mesures.set(d.document_id, e);
  if (
    e.button_id !== "document_print" ||
    e.screen !== "R3" ||
    e.artifact_id !== d.document_id
  )
    return;
  if (e.type === "button_exposed") expositions.add(e.exposure_id);
  if (
    e.type === "button_clicked" &&
    e.activity_origin === "user" &&
    expositions.has(e.exposure_id)
  ) {
    demandes.set(d.document_id, {
      support: d.support,
      mesure: mesures.get(d.document_id),
    });
  }
}

function actualiserDocument(s, e) {
  if (e.type === "result_displayed") {
    if (s.resultat?.revision !== e.revision) effacer(s, null);
    s.resultat = e;
  }
  if (!s.resultat || e.revision !== s.resultat.revision) return;
  if (e.type === "result_invalidated") {
    s.resultat = null;
    effacer(s, null);
  }
  if (e.type === "document_invalidated") effacer(s, e.document_revision);
  if (
    e.type === "document_displayed" &&
    s.resultat?.can_complete &&
    (!s.attendu || e.document_revision === s.attendu)
  ) {
    if (s.document?.document_id !== e.document_id) s.expositions.clear();
    s.document = e;
    s.attendu = e.document_revision;
  }
}

function effacer(s, attendu) {
  s.document = null;
  s.attendu = attendu;
  s.expositions.clear();
}

function classe(taille) {
  if (taille >= 9) return "gte_9";
  if (taille >= 8) return "gte_8_lt_9";
  if (taille >= 7) return "gte_7_lt_8";
  return "lt_7";
}

function complet(m) {
  return (
    m?.expected_field_ids.length > 0 &&
    m.field_measurements.length === m.expected_field_ids.length
  );
}

function metrique(key, label, n, unit = "count") {
  return { key, label, cell: cellule(n, unit) };
}

function couverture(docs) {
  const mesures = docs.map((d) => d.mesure).filter(Boolean);
  const complets = mesures.filter(complet).length;
  const vides = mesures.filter((m) => !m.expected_field_ids.length).length;
  const sansMesure =
    docs.length -
    mesures.filter(
      (m) => m.field_measurements.length || !m.expected_field_ids.length,
    ).length;
  const partiels = docs.length - complets - vides;
  const champs = (cle) => mesures.reduce((n, m) => n + m[cle].length, 0);
  return {
    summary: [
      metrique("requested", "Versions avec impression demandée", docs.length),
      metrique("complete", "Versions mesurées complètement", complets),
      metrique(
        "expected_fields",
        "Champs attendus identifiés",
        champs("expected_field_ids"),
      ),
      metrique(
        "measured_fields",
        "Champs mesurés",
        champs("field_measurements"),
      ),
      metrique("without_measurement", "Versions sans mesure", sansMesure),
      metrique("not_applicable", "Versions sans champ complété", vides),
    ],
    warnings: avertissements(partiels),
  };
}

function avertissements(partiels) {
  if (!partiels) return [];
  return [
    `Couverture partielle · ${partiels} version(s) avec des mesures absentes ou incomplètes.`,
  ];
}

function repartition(docs) {
  const completes = docs.map((d) => d.mesure).filter(complet);
  const minima = completes.map((m) =>
    classe(Math.min(...m.field_measurements.map((f) => f.font_size_pt))),
  );
  return {
    kind: "stack",
    items: classes.map(([id, label]) => {
      const n = minima.filter((c) => c === id).length;
      return {
        id,
        label,
        count: cellule(n),
        share: cellule(
          minima.length ? (100 * n) / minima.length : null,
          "percent",
        ),
      };
    }),
  };
}

function tableau(docs, filtres, sort = []) {
  const groupes = new Map();
  for (const { support, mesure } of docs) {
    for (const { field_id, font_size_pt } of mesure?.field_measurements ?? []) {
      if (
        filtres.font_size_class &&
        filtres.font_size_class !== "all" &&
        filtres.font_size_class !== classe(font_size_pt)
      )
        continue;
      const id = JSON.stringify([support, field_id, font_size_pt]);
      const groupe = groupes.get(id) ?? {
        id,
        document: support,
        field: field_id,
        font_size_pt,
        count: 0,
      };
      groupe.count++;
      groupes.set(id, groupe);
    }
  }
  const valeurs = [...groupes.values()].sort((a, b) => comparer(a, b, sort));
  const rows = valeurs.map(ligne);
  return {
    kind: "table",
    columns: colonnes,
    rows,
    row_count: rows.length,
    next_cursor: null,
  };
}

function comparer(a, b, sort) {
  for (const { key, direction } of sort) {
    if (!colonnes.some((c) => c.key === key)) continue;
    const v =
      typeof a[key] === "number"
        ? a[key] - b[key]
        : a[key].localeCompare(b[key], "fr");
    if (v) return direction === "desc" ? -v : v;
  }
  return a.id.localeCompare(b.id, "fr");
}

function ligne(r) {
  const dim = (key, id) => ({ key, id, label: id, status: "available" });
  return {
    row_id: r.id,
    dimensions: [dim("document", r.document), dim("field", r.field)],
    metrics: [
      metrique("font_size_pt", "Taille typo", r.font_size_pt, "pt"),
      metrique("count", "Nb. de cas", r.count),
    ],
  };
}
