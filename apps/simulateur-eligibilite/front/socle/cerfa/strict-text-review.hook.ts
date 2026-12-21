import { useState } from "react";
import type { CerfaDto } from "../../../core/socle/cerfa";
import type { Cerfa, StrictMeasure, StrictReview } from "./cerfa.types";
import { useMeasureAttempt } from "./measure.hook";
import { StrictEntriesService } from "./strict-entries.service";

type Texts = Readonly<Record<string, string>>;
type NoBasis = undefined;

type Edits = {
  readonly accepted: Texts;
  basisOf(entry: string): string | NoBasis;
};

type ReviewedText = {
  readonly entry: string;
  readonly review: StrictReview;
  readonly text: string;
  readonly composed: string;
  readonly notice: string | undefined;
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
type NoNotice = undefined;
type NoMention = undefined;

type Review = {
  readonly wanted: boolean;
  readonly of: (dto: CerfaDto, edits: Edits) => StrictTextsReview | NoReview;
};

export function useStrictTextsReview(cerfa: Cerfa<CerfaDto> | null): Review {
  const entries = cerfa ? reviewedIn(cerfa) : [];
  const { measure, failed, retry } = useMeasureAttempt(
    cerfa,
    entries.length > 0,
  );
  const [typed, setTyped] = useState<Texts>({});
  return {
    wanted: entries.length > 0,
    of: reviewsOf({ entries, typed, setTyped, measure, retry, failed }),
  };
}

type ReviewParts = {
  readonly entries: readonly { entry: string; review: StrictReview }[];
  readonly typed: Texts;
  readonly setTyped: (update: (previous: Texts) => Texts) => void;
  readonly measure: ReturnType<typeof useMeasureAttempt>["measure"];
  readonly retry: () => void;
  readonly failed: boolean;
};

function reviewsOf({
  entries,
  typed,
  setTyped,
  measure,
  retry,
  failed,
}: ReviewParts): Review["of"] {
  return (dto, edits) => {
    if (entries.length === 0) return undefined;
    const texts = entries.map((item) =>
      reviewedTextOf(item, dto, edits, typed, setTyped, {
        measure,
        retry,
        failed,
      }),
    );
    const blocked = texts.some(({ measured }) => !measured?.fits);
    return { texts, blocked, typed };
  };
}

function reviewedTextOf(
  { entry, review }: { entry: string; review: StrictReview },
  dto: CerfaDto,
  edits: Edits,
  typed: Texts,
  setTyped: (update: (previous: Texts) => Texts) => void,
  { measure, retry, failed }: Pick<ReviewParts, "measure" | "retry" | "failed">,
): ReviewedText {
  const composed = StrictEntriesService.textOf(dto, entry);
  const accepted = edits.accepted[entry];
  const text = typed[entry] ?? accepted ?? composed;
  return {
    entry,
    review,
    text,
    composed,
    notice: noticeOf({
      review,
      composed,
      accepted,
      basis: edits.basisOf(entry),
      retouched: typed[entry] !== undefined,
    }),
    measured: measure?.(entry, text),
    onRetry: failed ? retry : undefined,
    onEdit: (edited: string) =>
      setTyped((previous) => ({ ...previous, [entry]: edited })),
  };
}

function noticeOf({
  review,
  composed,
  accepted,
  basis,
  retouched,
}: {
  readonly review: StrictReview;
  readonly composed: string;
  readonly accepted: string | undefined;
  readonly basis: string | undefined;
  readonly retouched: boolean;
}): string | NoNotice {
  const watched = review.watched;
  if (!watched || accepted === undefined || retouched) return undefined;
  return mentionIn(basis, watched.mentions) ===
    mentionIn(composed, watched.mentions)
    ? undefined
    : watched.message;
}

function mentionIn(
  text: string | undefined,
  mentions: readonly string[],
): string | NoMention {
  if (text === undefined) return undefined;
  return mentions.find((mention) => text.includes(mention));
}

function reviewedIn(cerfa: Cerfa<CerfaDto>) {
  return StrictEntriesService.of(cerfa).flatMap(({ entry, strict }) =>
    strict.review ? [{ entry, review: strict.review }] : [],
  );
}
