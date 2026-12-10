import { useEffect } from "react";
import type { FirstResult } from "../../model.types";
import { type ButtonTracking, useButtonTracking } from "../boutons/button.hook";
import type { Button } from "../boutons/button-place.vo";
import {
  useAnalyticsUseCases,
  useJourney,
} from "../use-cases-in-the-tree.hook";
import type { ResultCodes } from "./revision.entity";

type Pending = null;

export type ResultTracking = {
  loaded: FirstResult | null;
  canComplete: boolean | Pending;
  codes: ResultCodes | null;
  buttons: readonly Button[];
};

export function useResultTracking({
  loaded,
  canComplete,
  codes,
  buttons,
}: ResultTracking): ButtonTracking {
  const useCases = useAnalyticsUseCases();
  const journeyOf = useJourney();
  // biome-ignore lint/correctness/useExhaustiveDependencies: un affichage par résultat chargé
  useEffect(() => {
    const journey = journeyOf();
    if (!useCases || !journey || !loaded || canComplete === null) return;
    const shown = { canComplete, codes };
    useCases.displayAResult.execute(journey, shown, buttons);
  }, [loaded, canComplete]);
  return useButtonTracking();
}
