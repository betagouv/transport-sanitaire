// Nomenclatures des issues et motifs confirmés par le modèle, complétées par le journal.
import schema from "../reference/schema-evenement.mjs";
export const issues = schema.properties.issue.enum;
export const documents = schema.properties.support.enum.filter(
  (id) => id !== "AUCUN",
);
export const modes = [
  "VP/TC",
  "VSL ou taxi conventionné",
  "Ambulance",
  "Avion ou bateau seul",
  "Trajet mixte",
  "Mode non renseigné",
  "TPMR",
  "Composition indéterminée",
];
// Couples établis par les attentes du modèle (5580-dossiers, scénarios livrés)
// et les branches qualifiées de cible_reason_code en v10.2.2 et v10.2.3.
const motifsParIssue = {
  ISSUE_PMT: ["CNAM_HTNM_HORS_MATERNITE", "MOTIF_QUALIFIE"],
  ISSUE_DAP_SANS_URGENCE: ["CNAM_HTNM_HORS_MATERNITE", "MOTIF_QUALIFIE"],
  ISSUE_DAP_URGENCE_ATTESTEE: ["CNAM_HTNM_HORS_MATERNITE", "MOTIF_QUALIFIE"],
  ISSUE_S3141: ["PERMISSION_MINEUR"],
  ISSUE_NON_ELIGIBLE: [
    "TRANSPORT_EXCLU_PROUVE",
    "SOIN_NON_COUVERT_PROUVE",
    "NON_COUVERTE_DECLAREE",
    "PREUVE_PRESTATION_ABSENTE",
    "AUCUN_MOTIF_TRANSPORT",
    "CNAM_HTNM_HORS_MATERNITE",
  ],
  ISSUE_CAISSE: [
    "DIALYSE_TYPE_NON_VERIFIABLE",
    "TRANSPORT_ETRANGER_CIRCUIT_A_CONFIRMER",
    "ALD_BASE_NON_VERIFIABLE",
    "MINEUR_RECONNAISSANCE_NON_VERIFIABLE",
    "CONVOCATION_CONDITION_NON_VERIFIABLE",
    "AUTRE_DROIT_NON_VERIFIABLE",
    "SAMSAH_DAP_SUPPORT_A_QUALIFIER",
    "PENSION_MILITAIRE_ACCORD_CIRCUIT_A_QUALIFIER",
    "CNAM_CENTRE15_INTERETABLISSEMENT",
    "CNAM_HTNM_HORS_MATERNITE",
    "DAP_AUTONOME_URGENCE_NON_VERIFIEE",
    "CNAM_ENGAGEMENT_MATERNITE_URGENCE",
    "SOINS_NON_VERIFIABLES",
  ],
  ISSUE_ETABLISSEMENT: ["ARTICLE80_ETABLISSEMENT"],
  ISSUE_PERMISSION_PATIENT: ["MOTIF_QUALIFIE"],
  ISSUE_CONVOCATION: ["CNAM_HTNM_HORS_MATERNITE", "MOTIF_QUALIFIE"],
  ISSUE_DAP_ETRANGER_A_EXAMINER: ["TRANSPORT_ETRANGER_EXAMEN_CAISSE"],
};

export function referencesIssuesVehicules(events) {
  const motifs = new Set(
    couples(events)
      .values()
      .flatMap((set) => [...set]),
  );
  const dimensions = (values) => [...values].map((id) => ({ id, label: id }));
  return {
    issues: dimensions(issues),
    documents: dimensions(documents),
    reasons: dimensions([...motifs].sort()),
    transport_modes: dimensions(modes),
  };
}

const formatMotif = new RegExp(schema.properties.reason_codes.items.pattern);
export function motifsRenseignes(e) {
  return Array.isArray(e.reason_codes) &&
    e.reason_codes.every(
      (code) => typeof code === "string" && formatMotif.test(code),
    )
    ? e.reason_codes
    : null;
}
export function couples(events) {
  const paires = new Map(
    Object.entries(motifsParIssue).map(([id, list]) => [id, new Set(list)]),
  );
  for (const e of events) {
    if (e.is_test || e.type !== "result_displayed" || !paires.has(e.issue))
      continue;
    for (const code of motifsRenseignes(e) ?? []) paires.get(e.issue).add(code);
  }
  return paires;
}
