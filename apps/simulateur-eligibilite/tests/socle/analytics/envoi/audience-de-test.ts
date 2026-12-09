import {
  type AnalyticsUseCases,
  analyticsUseCases,
} from "../../../../front/socle/analytics";
import type { AudienceEvent } from "../../../../front/socle/analytics/envoi/audience-event.entity";
import { BUILD } from "./journal-de-test";

export function audienceDeTest(): {
  analytics: AnalyticsUseCases;
  mesures: AudienceEvent[];
} {
  const mesures: AudienceEvent[] = [];
  const port = { track: (evenement: AudienceEvent) => mesures.push(evenement) };
  return {
    analytics: analyticsUseCases(port, { record: async () => {} }, BUILD),
    mesures,
  };
}

export const nomsEtValeurs = (mesures: AudienceEvent[]) =>
  mesures.map(({ name, value }) =>
    value === undefined ? name : [name, value],
  );
