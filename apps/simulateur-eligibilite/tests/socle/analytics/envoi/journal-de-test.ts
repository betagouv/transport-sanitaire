import {
  type AnalyticsUseCases,
  analyticsUseCases,
  DiscardingAudience,
} from "../../../../front/socle/analytics";
import type {
  AnalyticsEvent,
  Provenance,
} from "../../../../shared/analytics/analytics-event.types";
import { parseAnAnalyticsEvent } from "../../../../shared/analytics/event.schema";

export const BUILD = { app_version: "0.8.0" };

export const PROVENANCE: Provenance = { ...BUILD, model_version: "10.2.1" };

export function journalDeTest(): {
  analytics: AnalyticsUseCases;
  envoyes: AnalyticsEvent[];
} {
  const envoyes: AnalyticsEvent[] = [];
  const port = {
    record: (evenement: AnalyticsEvent) => {
      if (!parseAnAnalyticsEvent(evenement))
        throw new Error(`Hors du contrat : ${JSON.stringify(evenement)}`);
      envoyes.push(evenement);
      return Promise.resolve();
    },
  };
  return {
    analytics: analyticsUseCases(new DiscardingAudience(), port, BUILD),
    envoyes,
  };
}
