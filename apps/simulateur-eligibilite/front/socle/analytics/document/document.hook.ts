import { type ButtonTracking, useButtonTracking } from "../boutons/button.hook";
import type { Button } from "../boutons/button-place.vo";
import type { AnalyticsUseCases } from "../container";
import type { DocumentRequest } from "../resultat/revision.entity";
import type { Journey } from "../simulation/journey.entity";
import {
  useAnalyticsUseCases,
  useJourney,
} from "../use-cases-in-the-tree.hook";
import type { DocumentContent } from "./document-version.entity";

export type DocumentTracking = ButtonTracking & {
  readonly displayed: (content: DocumentContent) => void;
  readonly failed: () => void;
  readonly withdrawn: () => void;
  readonly launched: (request: DocumentRequest) => void;
  readonly delivered: () => void;
};

export function useDocumentTracking(
  buttons: readonly Button[],
): DocumentTracking {
  const tracked = useTracked();
  return {
    ...useButtonTracking(),
    displayed: (content) =>
      tracked((u, j) => u.displayADocument.execute(j, content, buttons)),
    failed: () => tracked((u, j) => u.failADocument.execute(j)),
    withdrawn: () => tracked((u, j) => u.withdrawADocument.execute(j)),
    launched: (request) =>
      tracked((u, j) => u.launchADocument.execute(j, request)),
    delivered: () => tracked((u, j) => u.deliverADownload.execute(j)),
  };
}

function useTracked() {
  const useCases = useAnalyticsUseCases();
  const journeyOf = useJourney();
  return (gesture: (useCases: AnalyticsUseCases, journey: Journey) => void) => {
    const journey = journeyOf();
    if (useCases && journey) gesture(useCases, journey);
  };
}
