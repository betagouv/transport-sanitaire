import type {
  ActivityOrigin,
  AnalyticsIntent,
  Boundary,
  ButtonId,
  ClosureReason,
  CONTRACT_VERSION,
  EventType,
  Issue,
  Mode,
  Screen,
  Support,
  TransportComposition,
} from "./analytics-event.constants.ts";

type FieldMeasurement = { field_id: string; font_size_pt: number };

export type AnalyticsEvent = {
  event_id: string;
  simulation_id: string;
  sequence: number;
  inactivity_ms?: number;
  occurred_at: string;
  version: typeof CONTRACT_VERSION;
  model_version: string;
  app_version: string;
  activity_origin: ActivityOrigin;
  type: EventType;
  screen?: Screen;
  revision?: string;
  document_revision?: string;
  intent?: AnalyticsIntent;
  establishment_id?: string;
  is_test?: boolean;
  question_id?: string;
  page_id?: string;
  exposure_id?: string;
  can_complete?: boolean;
  issue?: Issue;
  mode?: Mode;
  transport_composition?: TransportComposition;
  reason_codes?: string[];
  document_id?: string;
  support?: Support;
  expected_field_ids?: string[];
  field_measurements?: FieldMeasurement[];
  field_group?: string;
  font_size_pt?: number;
  button_id?: ButtonId;
  artifact_id?: string;
  boundary?: Boundary;
  closure_reason?: ClosureReason;
  lifecycle_version?: typeof CONTRACT_VERSION;
  service_id?: string;
};

export type RattachementDuParcours = Pick<
  AnalyticsEvent,
  "establishment_id" | "service_id"
>;

export type Provenance = Pick<AnalyticsEvent, "model_version" | "app_version"> &
  RattachementDuParcours;

export type EventDetails = Omit<
  AnalyticsEvent,
  | "event_id"
  | "simulation_id"
  | "sequence"
  | "occurred_at"
  | "version"
  | "activity_origin"
  | keyof Provenance
>;
