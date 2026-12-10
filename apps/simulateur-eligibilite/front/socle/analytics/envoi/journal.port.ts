import type { AnalyticsEvent } from "../../../../shared/analytics/analytics-event.types";

export interface Journal {
  record(event: AnalyticsEvent): Promise<void>;
}
