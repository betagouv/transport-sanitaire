import {
  useAnalyticsUseCases,
  useJourney,
} from "../use-cases-in-the-tree.hook";
import type { Button } from "./button-place.vo";

export type ButtonTracking = {
  readonly pressed: (button: Button) => void;
};

export function useButtonTracking(): ButtonTracking {
  const useCases = useAnalyticsUseCases();
  const journeyOf = useJourney();
  return {
    pressed(button) {
      const journey = journeyOf();
      if (useCases && journey) useCases.pressAButton.execute(journey, button);
    },
  };
}
