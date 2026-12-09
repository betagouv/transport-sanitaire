// Le placement de la page ouverte, gardé pour le retour sur une page validée
// (`placement.vo.ts`). Ce qui est gardé vit hors du questionnaire
// (`remembered-placements.entity.ts`) : un résultat le démonte, et
// « Précédent » le remonte.

import { useState } from "react";
import type {
  Answers,
  AskedQuestion,
} from "../../../core/socle/questionnaire-engine";
import type { Placement } from "./placement.vo";
import type { RememberedPlacements } from "./remembered-placements.entity";

/** La page ouverte, et ce qu'elle affiche. */
type OpenedPage = {
  readonly page: { readonly id: string };
  readonly questions: readonly AskedQuestion[];
};

/**
 * Le placement de la page ouverte. `remember` le garde pour un retour sur la
 * page : à appeler quand elle se valide. « Précédent » l'abandonne, avec le
 * brouillon.
 */
export function usePlacement(
  { page: { id: page }, questions }: OpenedPage,
  draft: Answers,
  remembered: RememberedPlacements,
) {
  const [last, setLast] = useState<{ page: string; placement: Placement }>();
  const previous = last?.page === page ? last.placement : remembered.of(page);
  const placement = previous.after(questions, draft);
  if (last?.page !== page || !placement.equals(last.placement))
    setLast({ page, placement });
  return {
    placement,
    remember: () => {
      remembered.keep(page, placement);
    },
  };
}
