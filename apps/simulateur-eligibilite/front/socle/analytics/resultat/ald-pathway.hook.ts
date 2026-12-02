// L'arrivée d'un parcours ALD sur le premier résultat, signalée à la
// mesure d'audience. Le simulateur calcule le verdict, qui lit le modèle.
//
// Le rattachement se lit ici, en session : il ne transite pas par le
// simulateur, qui ignore qui prescrit.

import { RattachementSessionService } from "../../rattachement";
import type { AldVerdict } from "../envoi/audience-event.entity";
import { useAnalyticsUseCases } from "../use-cases-in-the-tree.hook";

/** Signale l'arrivée d'un parcours ALD sur le premier résultat. */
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
