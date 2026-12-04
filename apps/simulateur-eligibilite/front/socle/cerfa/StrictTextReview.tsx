// Un texte strict à relire avant le document : tout le texte, modifiable, sous
// les dernières questions du complément. Dessous, une phrase à la fois, selon
// qu'il déborde, qu'il tient ou qu'il est vide, puis son compteur « caractères
// saisis / maximum ». Trop long, la phrase est une erreur reliée au champ et
// le compteur passe en rouge. Rien ne tronque la saisie, pas même un collage.
//
// La mesure est celle du PDF. Tant qu'elle se charge, le champ n'a ni compteur
// ni erreur. Le passage d'une phrase à l'autre s'annonce une fois, pas à chaque
// frappe. Rien de la saisie ne part au journal.

import { useId } from "react";
import type { StrictMeasure, StrictReview } from "./cerfa.types";

type Props = {
  readonly review: StrictReview;
  readonly text: string;
  /** La mesure du texte. Absente tant qu'elle se charge. */
  readonly measured: StrictMeasure | undefined;
  readonly onEdit: (text: string) => void;
};

export function StrictTextReview({ review, text, measured, onEdit }: Props) {
  const id = useId();
  const [said, counter] = [`${id}-phrase`, `${id}-compteur`];
  const overflowing = measured !== undefined && !measured.fits;
  const sentence = sentenceOf(review, text, overflowing);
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
        aria-describedby={`${said} ${counter}`}
        onChange={(event) => onEdit(event.target.value)}
      />
      <Said
        ids={{ said, counter }}
        {...{ sentence, overflowing, text, measured }}
      />
    </div>
  );
}

// ---- implémentation ----

// Sous le champ : la phrase, le compteur, et l'annonce de la phrase.
function Said({
  ids,
  sentence,
  overflowing,
  text,
  measured,
}: Pick<Props, "text" | "measured"> & {
  ids: { said: string; counter: string };
  sentence: string;
  overflowing: boolean;
}) {
  const tone = overflowing ? "fr-message--error" : "fr-message--info";
  return (
    <>
      <p
        id={ids.said}
        className={overflowing ? "fr-error-text" : "fr-info-text"}
      >
        {sentence}
      </p>
      <p id={ids.counter} className={`fr-message ${tone}`}>
        {measured &&
          `${Array.from(text).length} / ${measured.maximum} caractères`}
      </p>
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
