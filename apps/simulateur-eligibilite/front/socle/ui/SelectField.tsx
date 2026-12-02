// Une liste déroulante : le `fr-select` du DSFR.

import type { ReactElement, ReactNode } from "react";
import { ErrorLines } from "./ErrorLines";

type Props = {
  id: string;
  label: string;
  hint?: string;
  /** Option affichée tant que rien n'est sélectionné. */
  placeholder: string;
  /** Une option `disabled` ne se choisit pas : elle sert de trait ou d'intitulé. */
  options: ReadonlyArray<{ value: string; label: string; disabled?: boolean }>;
  value: string;
  onChange: (value: string) => void;
  /** Un message par ligne, sous la liste. */
  errors?: readonly string[];
  /** Met le libellé en avant, quand le champ est la question de la page. */
  lead?: boolean;
  /**
   * Ce qui s'affiche juste sous la liste : les questions de l'option choisie,
   * dans leur panneau (`ConditionalPanel`).
   */
  below?: ReactNode;
};

export function SelectField(props: Props): ReactElement {
  const invalid = props.errors !== undefined && props.errors.length > 0;
  const messageId = `${props.id}-message`;
  return (
    <div
      className={`fr-select-group${invalid ? " fr-select-group--error" : ""}`}
    >
      <Label {...props} />
      <select
        className={`fr-select${invalid ? " fr-select--error" : ""}`}
        id={props.id}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        aria-describedby={invalid ? messageId : undefined}
      >
        <Options placeholder={props.placeholder} options={props.options} />
      </select>
      {props.errors && invalid && (
        <p id={messageId} className="fr-error-text">
          <ErrorLines errors={props.errors} />
        </p>
      )}
      {props.below}
    </div>
  );
}

// ---- implémentation ----

function Label({ id, label, hint, lead }: Props): ReactElement {
  return (
    <label className={`fr-label${lead ? " fr-text--lead" : ""}`} htmlFor={id}>
      {label}
      {hint && <span className="fr-hint-text">{hint}</span>}
    </label>
  );
}

// Les options de la liste. La première tient lieu d'invite : on ne peut pas la
// choisir, et elle disparaît de la liste ouverte.
function Options({
  placeholder,
  options,
}: Pick<Props, "placeholder" | "options">): ReactElement {
  return (
    <>
      <option value="" disabled hidden>
        {placeholder}
      </option>
      {options.map((option) => (
        <option
          key={option.value}
          value={option.value}
          disabled={option.disabled}
        >
          {option.label}
        </option>
      ))}
    </>
  );
}
