// L'invitation à donner son avis (COR-13 de la v10.1.3) : un lien que le
// modèle nomme et adresse. Il ouvre l'adresse exacte, sans rien y ajouter,
// dans un nouvel onglet que les lecteurs d'écran entendent annoncer. Rien ne
// l'ouvre seul. Il ne s'imprime pas. C'est un bouton de la barre d'actions
// (V02) : à droite, juste avant la complétion quand elle est offerte.
//
// | Ce que le prescripteur est venu faire | Le résultat se complète | R2 | R3 |
// |---|---|---|---|
// | vérifier | non | oui | sans objet |
// | vérifier | oui | oui | oui, une fois le document prêt |
// | prescrire | non | oui | sans objet |
// | prescrire | oui | non | oui, une fois le document prêt |
//
// Sans intention connue, aucun lien : on ne la suppose pas.

import type { ReactElement } from "react";
import type { Context } from "../../../../core/socle/questionnaire-engine";
import type { Intent, Model } from "../../model.types";
import "./feedback-link.css";

/** L'avis que le modèle propose pour ces réponses. `null` : aucun. */
export type FeedbackOffer = { url: string; label: string; intent: Intent };

export function feedbackOf(
  model: Model,
  context: Context,
): { url: string; label: string; intent: Intent } | null {
  const { feedback } = model;
  if (!feedback || !model.core.intent) return null;
  const intent = model.core.intent.in(context);
  return intent && { url: feedback.url, label: feedback.label, intent };
}

/** L'avis sous le premier résultat : pas quand un document est à préparer. */
export function onFirstResult(
  offer: FeedbackOffer | null,
  completes: boolean,
): FeedbackOffer | null {
  return offer?.intent === "check" || !completes ? offer : null;
}

/** `onClick` : le lien est activé, à la souris, au clavier ou au doigt. */
export function FeedbackLink({
  offer,
  onClick,
}: {
  offer: FeedbackOffer;
  onClick?: () => void;
}): ReactElement {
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
