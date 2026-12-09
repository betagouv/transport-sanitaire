export const SCHEMA_VERSION = 5;

export const CONTRACT_VERSION = "10.2.3";

export const EVENT_TYPES = [
  "simulation_started",
  "intent_selected",
  "phase_entered",
  "phase_completed",
  "phase_boundary_displayed",
  "question_exposed",
  "question_interacted",
  "question_validated",
  "question_hidden",
  "page_validated",
  "navigation_clicked",
  "result_displayed",
  "result_invalidated",
  "document_invalidated",
  "document_displayed",
  "document_print_requested",
  "document_download_requested",
  "document_download_succeeded",
  "document_generation_failed",
  "feedback_exposed",
  "feedback_clicked",
  "simulation_closed",
  "simulation_resumed",
  "button_exposed",
  "button_clicked",
  "document_typography_measured",
] as const;

export type EventType = (typeof EVENT_TYPES)[number];

export const SCREENS = ["P0", "P1", "P2", "R2", "P3", "R3"] as const;

export type Screen = (typeof SCREENS)[number];

export const PHASES = ["P1", "P2", "P3"] as const;

export type Phase = (typeof PHASES)[number];

export const BOUNDARIES = ["first", "last"] as const;

export type Boundary = (typeof BOUNDARIES)[number];

export const ISSUES = [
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
] as const;

export type Issue = (typeof ISSUES)[number];

export const SUPPORTS = ["S3138g", "S3139h", "S3141", "AUCUN"] as const;

export type Support = (typeof SUPPORTS)[number];

export const MODES = [
  "TAP",
  "TPMR",
  "AMBULANCE",
  "VEHICULE_PERSONNEL",
  "TRANSPORT_COMMUN",
] as const;

export type Mode = (typeof MODES)[number];

export const TRANSPORT_COMPOSITIONS = [
  "terrestrial_only",
  "regular_line_only",
  "mixed",
  "unknown",
  "not_applicable",
] as const;

export type TransportComposition = (typeof TRANSPORT_COMPOSITIONS)[number];

export const BUTTON_IDS = [
  "patient_sheet_print",
  "patient_sheet_download",
  "document_print",
  "document_download",
] as const;

export type ButtonId = (typeof BUTTON_IDS)[number];

export const ACTIVITY_ORIGINS = ["user", "background", "replay"] as const;

export type ActivityOrigin = (typeof ACTIVITY_ORIGINS)[number];

export const CLOSURE_REASONS = [
  "inactivity",
  "new_simulation",
  "explicit_end",
] as const;

export type ClosureReason = (typeof CLOSURE_REASONS)[number];

export const INTENTS = [
  "eligibilite_seule",
  "eligibilite_et_prescription",
] as const;

export type AnalyticsIntent = (typeof INTENTS)[number];
