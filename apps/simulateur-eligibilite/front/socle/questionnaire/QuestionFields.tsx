import type { ReactNode } from "react";
import type { AskedQuestion } from "../../../core/socle/questionnaire-engine";

import { ConditionalPanel, SecondaryButton } from "../ui";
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
        onReveal={(action, open) =>
          questionnaire.reveal(question, action, open)
        }
        below={below}
        after={recoveryOf(counter.retry, links, questionnaire.revisit)}
      />
    );
  };
}

function recoveryOf(
  retry: (() => void) | undefined,
  links: readonly RevisitLink[],
  onOpen: (question: string) => void,
) {
  if (retry)
    return <SecondaryButton onClick={retry}>Réessayer</SecondaryButton>;
  return <RevisitLinks links={links} onOpen={onOpen} />;
}

function panelOf(fields: readonly ReactNode[]): ReactNode {
  return fields.length > 0 ? (
    <ConditionalPanel>{fields}</ConditionalPanel>
  ) : null;
}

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
