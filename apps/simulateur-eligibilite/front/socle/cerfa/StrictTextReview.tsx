// Un texte strict à relire avant le document : tout le texte, modifiable, sous
// les dernières questions du complément. Dessous, une phrase à la fois, selon
// qu'il déborde, qu'il tient ou qu'il est vide, puis son compteur « caractères
// saisis / maximum ». Trop long, la phrase est une erreur reliée au champ et
// le compteur passe en rouge. Rien ne tronque la saisie, pas même un collage.
//
// La mesure est celle du PDF. Tant qu'elle se charge, le champ n'a ni compteur
// ni erreur. Si elle ne se charge pas, la phrase le dit, le texte reste, et
// « Réessayer » la retente : ce n'est pas un texte trop long. Le passage d'une phrase à l'autre s'annonce une fois, pas à chaque
// frappe. Rien de la saisie ne part au journal.

import { useId } from "react";
import type { StrictMeasure, StrictReview } from "./cerfa.types";

type Props = {
  readonly review: StrictReview;
  readonly text: string;
  /** La mesure du texte. Absente tant qu'elle se charge. */
  readonly measured: StrictMeasure | undefined;
  /** La mesure ne s'est pas chargée : de quoi la retenter. */
  readonly onRetry: (() => void) | undefined;
  readonly onEdit: (text: string) => void;
};

const UNMEASURED =
  "La longueur de ce texte n’a pas pu être vérifiée. Réessayez pour continuer.";

export function StrictTextReview({
  review,
  text,
  measured,
  onRetry,
  onEdit,
}: Props) {
  const id = useId();
  const [said, counter] = [`${id}-phrase`, `${id}-compteur`];
  const overflowing = measured !== undefined && !measured.fits;
  const sentence = onRetry ? UNMEASURED : sentenceOf(review, text, overflowing);
  const wrong = overflowing || onRetry !== undefined;
  return (
    <div
      className={`fr-input-group${overflowing ? " fr-input-group--error" : ""}`}
    >
      <label className="fr-label" htmlFor={id}>
        {review.label}
      </label>
      <textarea
        id={id}
        className={`fr-input${overflowing ? " fr-input--error" : ""}`}
        rows={4}
        value={text}
        aria-invalid={overflowing}
        aria-describedby={measured ? `${said} ${counter}` : said}
        onChange={(event) => onEdit(event.target.value)}
      />
      <Said ids={{ said, counter }} {...{ sentence, wrong, text, measured }} />
      {onRetry && <Retry onRetry={onRetry} />}
    </div>
  );
}

// ---- implémentation ----

// Retente la mesure qui ne s'est pas chargée, sans valider la page.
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

// Sous le champ : la phrase, le compteur, et l'annonce de la phrase.
function Said({
  ids,
  sentence,
  wrong,
  text,
  measured,
}: Pick<Props, "text" | "measured"> & {
  ids: { said: string; counter: string };
  sentence: string;
  /** La phrase est une erreur : le texte déborde, ou ne se mesure pas. */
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
