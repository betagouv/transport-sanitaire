import { useState } from "react";
import type { CerfaDto } from "../../../core/socle/cerfa";
import type { Cerfa, StrictMeasure, StrictReview } from "./cerfa.types";
import { useMeasureAttempt } from "./measure.hook";
import { StrictEntriesService } from "./strict-entries.service";

type Texts = Readonly<Record<string, string>>;

type ReviewedText = {
  readonly entry: string;
  readonly review: StrictReview;
  readonly text: string;
  readonly measured: StrictMeasure | undefined;
  readonly onRetry: (() => void) | undefined;
  readonly onEdit: (text: string) => void;
};

export type StrictTextsReview = {
  readonly texts: readonly ReviewedText[];
  readonly blocked: boolean;
  readonly typed: Texts;
};

type NoReview = undefined;

type Review = {
  readonly wanted: boolean;
  readonly of: (dto: CerfaDto, accepted: Texts) => StrictTextsReview | NoReview;
};

export function useStrictTextsReview(cerfa: Cerfa<CerfaDto> | null): Review {
  const entries = cerfa ? reviewedIn(cerfa) : [];
  const { measure, failed, retry } = useMeasureAttempt(
    cerfa,
    entries.length > 0,
  );
  const [typed, setTyped] = useState<Texts>({});
  const of: Review["of"] = (dto, accepted) => {
    if (entries.length === 0) return undefined;
    const texts = entries.map(({ entry, review }) => {
      const composed = StrictEntriesService.textOf(dto, entry);
      const text = typed[entry] ?? accepted[entry] ?? composed;
      return {
        entry,
        review,
        text,
        measured: measure?.(entry, text),
        onRetry: failed ? retry : undefined,
        onEdit: (edited: string) =>
          setTyped((previous) => ({ ...previous, [entry]: edited })),
      };
    });
    const blocked = texts.some(({ measured }) => !measured?.fits);
    return { texts, blocked, typed };
  };
  return { wanted: entries.length > 0, of };
}

function reviewedIn(cerfa: Cerfa<CerfaDto>) {
  return StrictEntriesService.of(cerfa).flatMap(({ entry, strict }) =>
    strict.review ? [{ entry, review: strict.review }] : [],
  );
}
