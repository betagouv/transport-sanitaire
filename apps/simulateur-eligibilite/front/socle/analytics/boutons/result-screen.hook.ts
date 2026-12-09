import { useLayoutEffect, useRef } from "react";
import type { Simulation } from "../../../../core/socle/simulation";
import type { ResultScreen } from "../simulation/journey.entity";
import {
  useAnalyticsUseCases,
  useJourney,
} from "../use-cases-in-the-tree.hook";

export function useResultScreen(
  screen: ResultScreen,
  simulation: Simulation,
): void {
  const useCases = useAnalyticsUseCases();
  const journeyOf = useJourney();
  const opened = useRef<Simulation | null>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: un affichage par simulation affichée
  useLayoutEffect(() => {
    const journey = journeyOf();
    if (!useCases || !journey || opened.current === simulation) return;
    opened.current = simulation;
    useCases.openAResultScreen.execute(journey, screen);
  }, [simulation]);
}
