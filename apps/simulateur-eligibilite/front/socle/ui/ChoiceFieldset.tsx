import { type ComponentProps, Fragment, type ReactNode, useRef } from "react";
import { type Help, PossibleAnswerHelp } from "./PossibleAnswerHelp";
import "./checkbox-card.css";
import "./choice-fieldset.css";

export type Choice = {
  value: string;
  label: string;
  description?: string;
  help?: Help;
  below?: ReactNode;
  input: ComponentProps<"input">;
};

export type Message = {
  state: "error" | "info";
  texts: readonly string[];
};

type Props = {
  id: string;
  type: "radio" | "checkbox";
  legend: string;
  hint?: string;
  choices: readonly Choice[];
  message?: Message;
  lead?: boolean;
  boldLabels?: boolean;
  clearable?: boolean;
  onClear?: () => void;
};

export function ChoiceFieldset(props: Props) {
  const { id, message, onClear } = props;
  const error = message?.state === "error";
  const fieldset = useRef<HTMLFieldSetElement>(null);
  return (
    <fieldset
      ref={fieldset}
      id={id}
      tabIndex={props.clearable ? -1 : undefined}
      className={`fr-fieldset socle-choice-fieldset${error ? " fr-fieldset--error" : ""}`}
      aria-labelledby={`${id}-legend ${id}-messages`}
    >
      <Legend {...props} />
      <div className="fr-fieldset__content">
        {props.choices.map((choice) => (
          <ChoiceInput key={choice.value} {...props} choice={choice} />
        ))}
      </div>
      {onClear && (
        <ClearChoice
          onClick={() => {
            onClear();
            fieldset.current?.focus();
          }}
        />
      )}
      <Messages id={id} message={message} error={error} />
    </fieldset>
  );
}

function ClearChoice({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      className="fr-btn fr-btn--tertiary-no-outline"
      onClick={onClick}
    >
      Effacer le choix
    </button>
  );
}

function Messages({
  id,
  message,
  error,
}: {
  id: string;
  message: Message | undefined;
  error: boolean;
}) {
  return (
    <div
      className="fr-messages-group"
      id={`${id}-messages`}
      aria-live={error ? "assertive" : "polite"}
    >
      {message?.texts.map((text) => (
        <p key={text} className={`fr-message fr-message--${message.state}`}>
          {text}
        </p>
      ))}
    </div>
  );
}

function Legend({ id, legend, hint, lead }: Props) {
  return (
    <legend
      id={`${id}-legend`}
      className={`fr-fieldset__legend fr-text--regular${lead ? " fr-text--lead" : ""}`}
    >
      {legend}
      {hint && <span className="fr-hint-text">{hint}</span>}
    </legend>
  );
}

function ChoiceInput({
  id,
  type,
  choice,
  boldLabels,
}: Props & { choice: Choice }) {
  const inputId = `${id}-${choice.value}`;
  return (
    <>
      <div className={`fr-${type}-group ${CARD[type]}`}>
        <input type={type} id={inputId} {...choice.input} />
        <label className="fr-label" htmlFor={inputId}>
          {boldLabels ? (
            <span className="fr-text--bold">{choice.label}</span>
          ) : (
            choice.label
          )}
          {choice.description && (
            <span className="fr-hint-text">
              <Lines text={choice.description} />
            </span>
          )}
        </label>
      </div>
      {choice.help && <PossibleAnswerHelp help={choice.help} />}
      {choice.below}
    </>
  );
}

const CARD = { radio: "fr-radio-rich", checkbox: "socle-checkbox-card" };

function Lines({ text }: { text: string }) {
  return text.split("\n").map((line, index) => (
    <Fragment key={line}>
      {index > 0 && <br />}
      {line}
    </Fragment>
  ));
}
