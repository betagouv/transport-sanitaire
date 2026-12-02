// Détaille les parcours effectivement observés. Le référentiel daté manquant est signalé par l’appelant.
import { createHash } from "node:crypto";
import { nombre, nommer, ratio } from "./etablissements-mesures.mjs";

const details = {
  A08: [
    ["p1", "Simulations initiées"],
    ["r2", "Simulations avec éligibilité obtenue"],
    ["can", "R2 permettant un document"],
    ["doc", "Simulations avec document obtenu"],
    ["abandon", "Abandons avant R2"],
  ],
  A09: [
    ["r2", "Simulations avec éligibilité obtenue"],
    ["can", "Résultats permettant un document"],
    ["doc", "Documents complétés"],
    ["rate", "Taux de complétion"],
  ],
  A11: [
    ["exposes", "Affichages"],
    ["cliques", "Affichages cliqués"],
    ["rate", "Taux de clic"],
  ],
};
const classes = [
  ["pmt", "PMT ou S3141", ["ISSUE_PMT", "ISSUE_S3141"]],
  [
    "dap",
    "DAP sous réserve d’accord",
    ["ISSUE_DAP_SANS_URGENCE", "ISSUE_DAP_URGENCE_ATTESTEE"],
  ],
  ["non", "Non-éligibilité confirmée", ["ISSUE_NON_ELIGIBLE"]],
  ["orientation", "Orientation AM", ["ISSUE_CONVOCATION"]],
  [
    "autre",
    "Autre financeur",
    ["ISSUE_ETABLISSEMENT", "ISSUE_PERMISSION_PATIENT"],
  ],
  [
    "a_confirmer",
    "À confirmer",
    ["ISSUE_CAISSE", "ISSUE_DAP_ETRANGER_A_EXAMINER"],
  ],
];

export function tableauEtablissements(rows, q, refs = {}) {
  const local = q.local_filters ?? {},
    detail = local.group_by_service !== false;
  const org = Map.groupBy(rows, (r) =>
    JSON.stringify([r.est, detail ? r.service : null]),
  );
  const labels = catalogue(refs ?? {});
  const result = [];
  const id = q.block_id;
  for (const [key, group] of org) {
    const [est, service] = JSON.parse(key);
    const dims = [dimension("establishment", est, labels.etabs.get(est))];
    if (detail)
      dims.push(
        dimension(
          "service",
          service,
          labels.services.get(JSON.stringify([est, service])),
        ),
      );
    const selected =
      id === "A09" ? group.filter((r) => intention(r, local.intention)) : group;
    for (const screen of id === "A11" ? ["R2", "R3"] : [null]) {
      const d = screen ? [...dims, dimension("screen", screen, screen)] : dims;
      result.push({
        row_id: JSON.stringify([est, service, screen]),
        dimensions: d,
        metrics: mesures(id, selected, screen),
      });
    }
  }
  return paginer(q, result, colonnes(id, detail));
}
function intention(row, option = "all") {
  if (option === "all") return true;
  return (
    {
      eligibility: "eligibilite_seule",
      eligibility_document: "eligibilite_et_prescription",
      unknown: null,
    }[option] === (row.intent ?? null)
  );
}
function catalogue(refs) {
  return {
    etabs: new Map((refs.establishments ?? []).map((v) => [v.id, v.label])),
    services: new Map(
      (refs.services ?? []).map((v) => [
        JSON.stringify([v.parent_id, v.id]),
        v.label,
      ]),
    ),
  };
}
function dimension(key, id, label) {
  return {
    key,
    id,
    label: label ?? id ?? "Non renseigné",
    status: id == null ? "not_provided" : "available",
  };
}
function colonnes(id, detail) {
  const dims = [["establishment", "Établissement"]];
  if (detail) dims.push(["service", "Service"]);
  if (id === "A11") dims.push(["screen", "Page"]);
  const metrics =
    id === "A16" ? resultats([]).map((v) => [v.key, v.label]) : details[id];
  const def =
    (type) =>
    ([key, label]) => ({ key, label, type, sortable: true });
  return [...dims.map(def("dimension")), ...metrics.map(def("metric"))];
}
function mesures(id, rows, screen) {
  if (id === "A16") return resultats(rows);
  const c = {};
  if (id === "A11") {
    for (const key of ["exposes", "cliques"])
      c[key] = rows.reduce((n, r) => n + r.feedback[screen][key], 0);
    c.rate = ratio(c.cliques, c.exposes);
  } else {
    for (const key of ["p1", "r2", "can", "doc", "abandon"])
      c[key] = rows.filter((r) => r[key]).length;
    c.rate = ratio(c.doc, c.can);
  }
  return details[id].map(([key, label]) =>
    nommer(key, label, key === "rate" ? c.rate : nombre(c[key])),
  );
}
function resultats(rows) {
  const current = rows.filter((r) => r.r2),
    n = current.length;
  const counts = classes.map(([key, label, issues]) => [
    key,
    label,
    current.filter((r) => issues.includes(r.issue)).length,
  ]);
  const classified = counts.reduce((sum, c) => sum + c[2], 0);
  const favorable = counts[0][2] + counts[1][2];
  return [
    nommer("r2", "Simulations avec R2", nombre(n)),
    ...[
      ["favorable", "Résultat favorable AM", favorable],
      ...counts,
      [
        "dap_sans_urgence",
        "Dont DAP sans urgence",
        current.filter((r) => r.issue === "ISSUE_DAP_SANS_URGENCE").length,
      ],
      [
        "dap_urgence",
        "Dont DAP avec urgence attestée",
        current.filter((r) => r.issue === "ISSUE_DAP_URGENCE_ATTESTEE").length,
      ],
      ["indisponible", "Résultat courant indisponible", n - classified],
    ].flatMap(([key, label, total]) => [
      nommer(key, label, nombre(total)),
      nommer(`${key}_rate`, `Part · ${label}`, ratio(total, n)),
    ]),
  ];
}
function paginer(q, rows, columns) {
  const sorting = q.sort?.length
    ? q.sort
    : [
        { key: "establishment", direction: "asc" },
        { key: "service", direction: "asc" },
      ];
  const sorted = rows.sort((a, b) => comparer(a, b, sorting));
  const size = Math.max(1, Math.min(q.page_size ?? 100, 200));
  const match = createHash("sha256")
    .update(
      JSON.stringify([
        q.snapshot_id,
        q.block_id,
        q.local_filters,
        q.sort,
        size,
      ]),
    )
    .digest("hex")
    .slice(0, 20);
  const start = debutPage(q.cursor, match);
  const end = start + size;
  return {
    kind: "table",
    columns,
    rows: sorted.slice(start, end),
    row_count: rows.length,
    next_cursor: end < rows.length ? `${match}:${end}` : null,
    summary: [],
  };
}
function comparer(a, b, sorting) {
  const val = (r, k) =>
    r.dimensions.find((v) => v.key === k)?.label ??
    r.metrics.find((v) => v.key === k)?.cell.value;
  for (const { key, direction } of sorting) {
    const x = val(a, key),
      y = val(b, key);
    if (x === y) continue;
    if (x == null) return 1;
    if (y == null) return -1;
    const cmp = typeof x === "string" ? x.localeCompare(y, "fr") : x - y;
    if (cmp) return direction === "desc" ? -cmp : cmp;
  }
  return a.row_id.localeCompare(b.row_id);
}

function debutPage(cursor, match) {
  let start = 0;
  if (cursor) {
    const [hash, offset] = String(cursor).split(":");
    if (
      hash !== match ||
      !/^\d+$/.test(offset) ||
      !Number.isSafeInteger(Number(offset))
    )
      throw new RangeError("Curseur invalide.");
    start = Number(offset);
  }
  return start;
}
