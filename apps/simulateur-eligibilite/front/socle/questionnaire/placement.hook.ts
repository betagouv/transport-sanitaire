import { useState } from "react";
import type {
  Answers,
  AskedQuestion,
} from "../../../core/socle/questionnaire-engine";
import type { Placement } from "./placement.vo";
import type { RememberedPlacements } from "./remembered-placements.entity";

type OpenedPage = {
  readonly page: { readonly id: string };
  readonly questions: readonly AskedQuestion[];
};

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
