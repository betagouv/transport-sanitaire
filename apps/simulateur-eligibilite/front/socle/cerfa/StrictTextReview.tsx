import { useId } from "react";
import type { StrictMeasure, StrictReview } from "./cerfa.types";

type Props = {
  readonly review: StrictReview;
  readonly text: string;
  readonly notice?: string;
  readonly measured: StrictMeasure | undefined;
  readonly onRetry: (() => void) | undefined;
  readonly onEdit: (text: string) => void;
};

const UNMEASURED =
  "La longueur de ce texte n’a pas pu être vérifiée. Réessayez pour continuer.";

export function StrictTextReview({
  review,
  text,
  notice,
  measured,
  onRetry,
  onEdit,
}: Props) {
  const id = useId();
  const ids = idsOf(id);
  const overflowing = measured !== undefined && !measured.fits;
  const sentence = onRetry ? UNMEASURED : sentenceOf(review, text, overflowing);
  const wrong = overflowing || onRetry !== undefined;
  return (
    <div
      className={`fr-input-group${overflowing ? " fr-input-group--error" : ""}`}
    >
      <Field
        id={id}
        ids={ids}
        {...{ review, text, notice, measured, onEdit, overflowing }}
      />
      <Said ids={ids} {...{ sentence, wrong, text, measured }} />
      {onRetry && <Retry onRetry={onRetry} />}
    </div>
  );
}

function idsOf(id: string) {
  return {
    said: `${id}-phrase`,
    counter: `${id}-compteur`,
    hint: `${id}-avis`,
  };
}

type Ids = ReturnType<typeof idsOf>;

function Field({
  id,
  ids,
  review,
  text,
  notice,
  measured,
  onEdit,
  overflowing,
}: Omit<Props, "onRetry"> & {
  id: string;
  ids: Ids;
  overflowing: boolean;
}) {
  return (
    <>
      <label className="fr-label" htmlFor={id}>
        {review.label}
      </label>
      <textarea
        id={id}
        className={`fr-input${overflowing ? " fr-input--error" : ""}`}
        rows={4}
        value={text}
        aria-invalid={overflowing}
        aria-describedby={describedBy({ ids, notice, measured })}
        onChange={(event) => onEdit(event.target.value)}
      />
      <Notice id={ids.hint} notice={notice} />
    </>
  );
}

function describedBy({
  ids: { said, counter, hint },
  notice,
  measured,
}: {
  ids: Ids;
  notice: string | undefined;
  measured: StrictMeasure | undefined;
}): string {
  return [
    ...(notice ? [hint] : []),
    ...(measured ? [`${said} ${counter}`] : [said]),
  ].join(" ");
}

function Notice({ id, notice }: { id: string; notice: string | undefined }) {
  if (!notice) return null;
  return (
    <p id={id} className="fr-message fr-message--info">
      {notice}
    </p>
  );
}

function Retry({ onRetry }: { onRetry: () => void }) {
  return (
    <button
      type="button"
      className="fr-btn fr-btn--secondary fr-btn--sm fr-mt-1w"
      onClick={onRetry}
    >
      Réessayer
    </button>
  );
}

function Said({
  ids,
  sentence,
  wrong,
  text,
  measured,
}: Pick<Props, "text" | "measured"> & {
  ids: Ids;
  sentence: string;
  wrong: boolean;
}) {
  const tone = wrong ? "fr-message--error" : "fr-message--info";
  return (
    <>
      <p id={ids.said} className={wrong ? "fr-error-text" : "fr-info-text"}>
        {sentence}
      </p>
      {measured && (
        <p id={ids.counter} className={`fr-message ${tone}`}>
          {`${Array.from(text).length} / ${measured.maximum} caractères`}
        </p>
      )}
      <p className="fr-sr-only" role="status">
        {sentence}
      </p>
    </>
  );
}

function sentenceOf(
  review: StrictReview,
  text: string,
  overflowing: boolean,
): string {
  if (overflowing) return review.overflowing;
  return text.trim() === "" ? review.empty : review.fitting;
}
