import { useLayoutEffect, useRef } from "react";
import type { Simulation } from "../../../../core/socle/simulation";
import type { Model } from "../../model.types";
import { RattachementSessionService } from "../../rattachement";
import {
  type OpenedJourney,
  useAnalyticsUseCases,
  useJourney,
} from "../use-cases-in-the-tree.hook";
import type { Journey } from "./journey.entity";

export function useRecordTheJourney(
  model: Model,
  simulation: Simulation,
  seeded: boolean,
): OpenedJourney {
  const useCases = useAnalyticsUseCases();
  const journey = useRef<Journey | null>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: un parcours par montage
  useLayoutEffect(() => {
    if (!useCases || journey.current) return;
    journey.current = useCases.startASimulation.execute({
      rattachement: RattachementSessionService.enSession(),
      seeded,
      modelVersion: model.version,
    });
  }, []);
  useLayoutEffect(() => {
    if (!useCases || !journey.current || !model.core.intent) return;
    const intent = model.core.intent.in(simulation.resultContext(new Date()));
    if (intent) useCases.selectAnIntent.execute(journey.current, intent);
  }, [useCases, model, simulation]);
  return journey;
}

export function useNewSimulation(
  journey: OpenedJourney,
  onNewSimulation: () => void,
): () => void {
  const useCases = useAnalyticsUseCases();
  return () => {
    if (useCases && journey.current)
      useCases.closeASimulation.execute(journey.current, "new_simulation");
    onNewSimulation();
  };
}

export function useGoBack(onGoBack: () => void): () => void {
  const useCases = useAnalyticsUseCases();
  const journeyOf = useJourney();
  return () => {
    const journey = journeyOf();
    if (useCases && journey) useCases.goBack.execute(journey);
    onGoBack();
  };
}
