// Les champs de la page ouverte. La page affiche son brouillon : une saisie ne
// compte qu'une fois la page validée. Une erreur de saisie s'affiche aussitôt,
// une incohérence au clic sur « Suivant ». Une question en erreur montre ses
// liens vers les réponses à revoir.
//
// Une question qui s'affiche sous une réponse (`shownUnder`) se pose dans le
// panneau de cette réponse, si elle est sélectionnée sur la page ; sinon, à son
// rang (`placement.vo.ts`). Un parent n'ouvre qu'un panneau, même
// pour plusieurs questions, et son apparition s'annonce sans bouger le focus.
// Il n'y a pas de panneau dans un panneau : la précision d'un champ déjà dans
// un panneau le suit dans ce même panneau, sans second fond ni retrait.

import type { ReactNode } from "react";
import type { AskedQuestion } from "../../../core/socle/questionnaire-engine";

import { ConditionalPanel } from "../ui";
import { usePanelAnnouncement } from "./announce-a-panel.hook";
import { CountATextService, type CounterOf } from "./count-a-text.service";
import { QuestionField } from "./QuestionField";
import type { QuestionnaireScreen } from "./questionnaire.hook";
import type { RevisitLink } from "./revisit-an-answer.service";
import { WordAProblemService } from "./word-a-problem.service";

export function QuestionFields({
  questionnaire,
  counterOf,
}: {
  questionnaire: QuestionnaireScreen;
  counterOf?: CounterOf;
}) {
  const field = fieldOf(questionnaire, counterOf);
  return (
    <>
      <PanelAnnouncement questionnaire={questionnaire} />
      {questionnaire.placement.inPlace().map(field)}
    </>
  );
}

// ---- implémentation ----

// Le champ d'une question à son rang, et sous chacune de ses réponses, le
// panneau des questions qui s'y placent. Dans un panneau, un champ n'en ouvre
// pas d'autre : ses propres précisions le suivent dans le même.
function fieldOf(
  questionnaire: QuestionnaireScreen,
  counterOf: CounterOf | undefined,
): (question: AskedQuestion) => ReactNode {
  const { placement } = questionnaire;
  const field = controlOf(questionnaire, counterOf);
  const inPanel = (question: AskedQuestion): ReactNode[] => [
    field(question),
    ...placement.underAnyAnswerOf(question.id).flatMap(inPanel),
  ];
  return (question) =>
    field(question, (value) =>
      panelOf(placement.under(question.id, value).flatMap(inPanel)),
    );
}

// Le champ d'une question, et ce qui s'affiche sous la réponse qu'on lui
// donne.
function controlOf(
  questionnaire: QuestionnaireScreen,
  counterOf: CounterOf | undefined,
): (
  question: AskedQuestion,
  below?: (possibleAnswer?: string) => ReactNode,
) => ReactNode {
  const { draft } = questionnaire;
  const counting = new CountATextService(counterOf);
  return (question, below) => {
    const answer = draft[question.id];
    const counter = counting.of(question.id, answer);
    const errors = [
      ...WordAProblemService.errorsOf(
        question,
        answer,
        questionnaire.showsInconsistencies,
      ),
      ...counter.errors,
    ];
    const links = errors.length > 0 ? questionnaire.revisitsOf(question) : [];
    return (
      <QuestionField
        key={question.id}
        question={question}
        answer={answer}
        errors={errors}
        counter={counter.text}
        onChange={(answer) => questionnaire.answer(question.id, answer)}
        below={below}
        after={<RevisitLinks links={links} onOpen={questionnaire.revisit} />}
      />
    );
  };
}

function panelOf(fields: readonly ReactNode[]): ReactNode {
  return fields.length > 0 ? (
    <ConditionalPanel>{fields}</ConditionalPanel>
  ) : null;
}

// Une zone que seul un lecteur d'écran lit : elle dit les questions qui
// apparaissent dans un panneau.
function PanelAnnouncement({
  questionnaire,
}: {
  questionnaire: QuestionnaireScreen;
}) {
  const text = usePanelAnnouncement(
    questionnaire.page.id,
    questionnaire.placement.nested,
  );
  return (
    <p className="fr-sr-only" aria-live="polite">
      {text}
    </p>
  );
}

// Les liens vers les réponses d'avant à revoir. Ce sont de vraies adresses :
// on peut les ouvrir au clavier, et le bouton Retour du navigateur en revient.
// Le clic passe par la simulation, qui garde le brouillon de la page quittée.
function RevisitLinks({
  links,
  onOpen,
}: {
  links: readonly RevisitLink[];
  onOpen: (question: string) => void;
}) {
  if (links.length === 0) return null;
  return (
    <ul className="fr-links-group fr-mt-1w">
      {links.map(({ label, href, question }) => (
        <li key={question}>
          <a
            className="fr-link"
            href={href}
            onClick={(event) => {
              event.preventDefault();
              onOpen(question);
            }}
          >
            {label}
          </a>
        </li>
      ))}
    </ul>
  );
}
