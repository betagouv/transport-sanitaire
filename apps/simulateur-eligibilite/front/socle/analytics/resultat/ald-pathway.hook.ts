import { RattachementSessionService } from "../../rattachement";
import type { AldVerdict } from "../envoi/audience-event.entity";
import { useAnalyticsUseCases } from "../use-cases-in-the-tree.hook";

export type AldResultReached = (verdict: AldVerdict, questions: number) => void;

export function useAldResultReached(): AldResultReached {
  const useCases = useAnalyticsUseCases();
  return (verdict, questions) =>
    useCases?.reachAnAldResult.execute(
      verdict,
      questions,
      RattachementSessionService.enSession(),
    );
}
