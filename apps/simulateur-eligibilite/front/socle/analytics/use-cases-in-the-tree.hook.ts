import { createContext, type RefObject, useContext } from "react";
import type { AnalyticsUseCases } from "./container";
import type { Journey } from "./simulation/journey.entity";

type NotGiven = null;

export type OpenedJourney = RefObject<Journey | null>;

const AnalyticsContext = createContext<AnalyticsUseCases | NotGiven>(null);
const JourneyContext = createContext<OpenedJourney | NotGiven>(null);

export const AnalyticsProvider = AnalyticsContext.Provider;
export const JourneyProvider = JourneyContext.Provider;

export function useAnalyticsUseCases(): AnalyticsUseCases | NotGiven {
  return useContext(AnalyticsContext);
}

export function useJourney(): () => Journey | NotGiven {
  const opened = useContext(JourneyContext);
  return () => opened?.current ?? null;
}
