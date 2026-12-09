import type { Context } from "../../../../core/socle/questionnaire-engine";
import type { Intent, Model } from "../../model.types";
import "./feedback-link.css";

export type FeedbackOffer = { url: string; label: string; intent: Intent };

export function feedbackOf(model: Model, context: Context) {
  const { feedback } = model;
  if (!feedback || !model.core.intent) return null;
  const intent = model.core.intent.in(context);
  return intent && { url: feedback.url, label: feedback.label, intent };
}

export function onFirstResult(
  offer: FeedbackOffer | null,
  completes: boolean,
): FeedbackOffer | null {
  return offer?.intent === "check" || !completes ? offer : null;
}

export function FeedbackLink({
  offer,
  onClick,
}: {
  offer: FeedbackOffer;
  onClick?: () => void;
}) {
  return (
    <a
      className="fr-btn socle-feedback__link fr-no-print"
      href={offer.url}
      target="_blank"
      rel="noopener noreferrer"
      referrerPolicy="no-referrer"
      onClick={onClick}
    >
      {offer.label}
      <span className="fr-sr-only"> (nouvel onglet)</span>
    </a>
  );
}
