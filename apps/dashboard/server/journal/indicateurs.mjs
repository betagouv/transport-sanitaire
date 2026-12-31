import { favorable, mesuresDuCycle } from "../reference/calculs.mjs";
import { jourDeParis } from "./cohorte.mjs";

const idsModes = [
  "VP/TC",
  "VSL ou taxi conventionné",
  "Ambulance",
  "Avion ou bateau seul",
  "Trajet mixte",
  "Mode non renseigné",
];
const codesIssues = [
  "ISSUE_PMT",
  "ISSUE_DAP_SANS_URGENCE",
  "ISSUE_DAP_URGENCE_ATTESTEE",
  "ISSUE_S3141",
  "ISSUE_NON_ELIGIBLE",
  "ISSUE_CAISSE",
  "ISSUE_ETABLISSEMENT",
  "ISSUE_PERMISSION_PATIENT",
  "ISSUE_CONVOCATION",
  "ISSUE_DAP_ETRANGER_A_EXAMINER",
];
export function indicateurs(c, period = c.period) {
  const present = (at) =>
    at != null &&
    jourDeParis(at) >= period.from &&
    jourDeParis(at) <= period.to;
  const p1 = c.rows.filter((r) => present(r.p1At));
  const p0 = c.rows.filter((r) => present(r.started));
  return indicateursDuGroupe(c.cycle, { p0, p1 });
}

export function indicateursDuGroupe(cycle, { p0, p1 }) {
  const base = mesuresDuCycle(
    p1,
    p1.flatMap((r) => r.events),
    cycle,
    { cycle: true, sheet: true },
  );
  const values = base.data;
  values.S01.metrics.push({
    key: "services",
    label: "Services ayant initié une simulation",
    cell: cellule(nombreServices(p1)),
  });
  resultats(values, p1);
  values.A13 = kpi(
    p0.filter(
      (r) =>
        retenu(r, "result_displayed", r.currentR2)?.issue ===
        "ISSUE_NON_ELIGIBLE",
    ).length,
    p0.filter((r) => r.firstR2 !== null).length,
  );
  Object.assign(values, produit(p1, p0), boutons(p1));
  return { values, abandon: base.abandonDetails };
}
export function cellule(n, unit = "count") {
  return {
    status: n === null ? "not_calculable" : "available",
    value: n,
    unit,
  };
}
function nombreServices(lignes) {
  const services = new Set();
  for (const row of lignes) {
    const start = row.events.find(
      (event) => event.type === "simulation_started",
    );
    if (start?.establishment_id && start.service_id) {
      services.add(JSON.stringify([start.establishment_id, start.service_id]));
    }
  }
  return services.size;
}
function resultats(values, p1) {
  const decisions = p1
    .map((r) => retenu(r, "result_displayed", r.currentR2))
    .filter(Boolean);
  const documents = p1
    .map((r) => retenu(r, "document_displayed", r.currentR3))
    .filter(Boolean);
  const favorables = decisions.filter((r) => favorable.has(r.issue));
  for (const [i, mode] of idsModes.entries())
    values[`V0${i + 1}`] = kpi(
      favorables.filter((r) => classe(r) === mode).length,
      favorables.length,
    );
  values.V07 = distributionModes(documents);
  values.V07.eligibility_items = distributionModes(favorables).items;
  values.ID05 = repartition(
    decisions.map((r) => r.issue),
    codesIssues,
  );
  values.ID06 = repartition(
    documents.map((r) => r.support),
    ["S3138g", "S3139h", "S3141"],
  );
}
function distributionModes(evenements) {
  return repartition(
    evenements
      .filter((e) => e.transport_composition !== "not_applicable")
      .map(classe),
    [...idsModes, "TPMR", "Composition indéterminée"],
  );
}
function kpi(n, d) {
  return {
    kind: "kpi",
    metrics: [
      { key: "count", label: "Nombre", cell: cellule(n) },
      { key: "denominator", label: "Base", cell: cellule(d) },
      {
        key: "rate",
        label: "Part",
        cell: cellule(d ? (100 * n) / d : null, "percent"),
      },
    ],
  };
}
function produit(p1, p0) {
  return {
    ...indicateursParcours({ p1, p0 }),
    K02: mediane(p1, "firstR2"),
    K03: mediane(p1, "firstR3"),
    K08: intentions(p1),
  };
}
export function indicateursParcours({ p1, p0 }) {
  const count = (fn) => p1.filter(fn).length;
  const hit = count((r) => r.firstR2 !== null),
    complet = count((r) => r.currentR2?.canComplete);
  const elig = p1.filter((r) => r.intent === "eligibilite_seule");
  const pres = p1.filter(
    (r) =>
      r.intent === "eligibilite_et_prescription" && r.currentR2?.canComplete,
  );
  return {
    K01: kpi(hit, p1.length),
    P01: kpi(p0.filter((r) => r.p1At !== null).length, p0.length),
    P02: kpi(hit, p1.length),
    P03: kpi(
      complet,
      count((r) => r.currentR2),
    ),
    P04: kpi(
      count((r) => r.currentR2?.canComplete && r.currentR3),
      complet,
    ),
    P05: kpi(
      elig.filter((r) => r.closed && r.firstR2 === null).length,
      elig.length,
    ),
    P06: kpi(pres.filter((r) => r.closed && !r.currentR3).length, pres.length),
  };
}
function intentions(p1) {
  return {
    ...repartition(
      p1.map((r) => r.intent ?? "Non renseigné"),
      ["eligibilite_seule", "eligibilite_et_prescription", "Non renseigné"],
    ),
    kind: "donut",
  };
}
function boutons(rows) {
  const out = {};
  for (const [i, id] of [
    "patient_sheet_print",
    "patient_sheet_download",
    "document_print",
    "document_download",
  ].entries()) {
    let n = 0,
      d = 0,
      actives = 0,
      exposees = 0;
    for (const r of rows) {
      const compte = actions(r, i, id);
      n += compte.n;
      d += compte.d;
      actives += Number(compte.n > 0);
      exposees += Number(compte.d > 0);
    }
    out[`ID0${i + 1}`] = kpi(actives, exposees);
    out[`K0${i + 4}`] = kpi(n, d);
  }
  return out;
}
function actions(r, i, id) {
  const artefact = i < 2 ? r.currentR2 : r.currentR3;
  if (!artefact) return { n: 0, d: 0 };
  const events = r.events.filter(
    (e) =>
      e.button_id === id &&
      e.revision === artefact.revision &&
      e.screen === (i < 2 ? "R2" : "R3") &&
      (i < 2 ||
        (e.document_id === artefact.document &&
          e.document_revision === artefact.documentRevision)),
  );
  const key = (e) => JSON.stringify([e.artifact_id, e.exposure_id]);
  const ex = new Set(
    events.filter((e) => e.type === "button_exposed").map(key),
  );
  const clicks = new Set(
    events
      .filter(
        (e) =>
          e.type === "button_clicked" &&
          e.activity_origin === "user" &&
          ex.has(key(e)),
      )
      .map(key),
  );
  return { n: clicks.size, d: ex.size };
}
export function retenu(r, type, ref) {
  if (!ref) return null;
  return r.events.findLast(
    (e) =>
      e.type === type &&
      e.revision === ref.revision &&
      (type === "result_displayed" ||
        (e.document_id === ref.document &&
          e.document_revision === ref.documentRevision)),
  );
}
export function classe(e) {
  if (e.transport_composition === "mixed") return "Trajet mixte";
  if (e.transport_composition === "regular_line_only")
    return "Avion ou bateau seul";
  if (e.transport_composition === "unknown") return "Composition indéterminée";
  return (
    {
      VEHICULE_PERSONNEL: "VP/TC",
      TRANSPORT_COMMUN: "VP/TC",
      AMBULANCE: "Ambulance",
      TAP: "VSL ou taxi conventionné",
      TPMR: "TPMR",
    }[e.mode] ?? "Mode non renseigné"
  );
}
function repartition(codes, labels) {
  const count = Map.groupBy(codes, (v) => v);
  return {
    kind: "stack",
    items: [...new Set([...labels, ...codes])].map((label) => {
      const n = count.get(label)?.length ?? 0;
      return {
        label,
        count: cellule(n),
        share: cellule(
          codes.length ? (100 * n) / codes.length : null,
          "percent",
        ),
      };
    }),
  };
}
function mediane(rows, key) {
  const ds = rows
    .filter((r) => r[key] != null && r[key] >= r.p1At)
    .map((r) => (r[key] - r.p1At) / 1000)
    .sort((a, b) => a - b);
  const n = ds.length;
  const value = n
    ? (ds[Math.floor((n - 1) / 2)] + ds[Math.floor(n / 2)]) / 2
    : null;
  return {
    kind: "kpi",
    metrics: [
      {
        key: "seconds",
        label: "Durée médiane",
        cell: cellule(value, "seconds"),
      },
      { key: "denominator", label: "Simulations", cell: cellule(n) },
    ],
  };
}
