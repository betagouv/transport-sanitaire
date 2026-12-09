import type { ReactNode } from "react";
import { ErrorLines } from "./ErrorLines";

type Props = {
  id: string;
  label: string;
  hint?: string;
  placeholder: string;
  options: ReadonlyArray<{ value: string; label: string; disabled?: boolean }>;
  value: string;
  onChange: (value: string) => void;
  errors?: readonly string[];
  lead?: boolean;
  below?: ReactNode;
};

export function SelectField(props: Props) {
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

function Label({ id, label, hint, lead }: Props) {
  return (
    <label className={`fr-label${lead ? " fr-text--lead" : ""}`} htmlFor={id}>
      {label}
      {hint && <span className="fr-hint-text">{hint}</span>}
    </label>
  );
}

function Options({
  placeholder,
  options,
}: Pick<Props, "placeholder" | "options">) {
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
