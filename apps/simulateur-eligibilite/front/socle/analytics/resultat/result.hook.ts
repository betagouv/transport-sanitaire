// Ce que le premier résultat signale au journal : son affichage, une fois son
// contenu chargé et la complétion connue, et les boutons qu'il offre, puis
// leurs clics. Ce qui part ou non est décidé par `Journey`.

import { useEffect } from "react";
import type { FirstResult } from "../../model.types";
import { type ButtonTracking, useButtonTracking } from "../boutons/button.hook";
import type { Button } from "../boutons/button-place.vo";
import {
  useAnalyticsUseCases,
  useJourney,
} from "../use-cases-in-the-tree.hook";
import type { ResultCodes } from "./revision.entity";

/** On ne sait pas encore si le résultat se complète : il charge. */
type Pending = null;

export type ResultTracking = {
  /** Le résultat chargé ; aucun tant qu'il charge. */
  loaded: FirstResult | null;
  canComplete: boolean | Pending;
  /** Les codes que le modèle déclare ; aucun s'il n'en déclare pas. */
  codes: ResultCodes | null;
  /** Les boutons que le résultat chargé offre. */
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
