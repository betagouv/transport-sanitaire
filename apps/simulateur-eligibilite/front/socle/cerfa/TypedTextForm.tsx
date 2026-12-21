import { useId, useState } from "react";
import type { TypedPart, TypedText } from "./cerfa.types";
import type { TypedParts } from "./typed-parts.vo";

type Props = {
  readonly typed: TypedText;
  readonly parts: TypedParts;
  readonly onEdit: (name: string, value: string) => void;
};

export function TypedTextForm({ typed, parts, onEdit }: Props) {
  return (
    <fieldset className="fr-fieldset">
      <legend className="fr-fieldset__legend fr-text--regular">
        {typed.title}
      </legend>
      <div className="fr-fieldset__element">
        <p className="fr-hint-text">{typed.hint}</p>
      </div>
      {typed.parts.map((part) => (
        <PartField key={part.name} part={part} parts={parts} onEdit={onEdit} />
      ))}
    </fieldset>
  );
}

type FieldProps = {
  readonly part: TypedPart;
  readonly parts: TypedParts;
  readonly onEdit: (name: string, value: string) => void;
};

function PartField({ part, parts, onEdit }: FieldProps) {
  const id = useId();
  const errorId = `${id}-erreur`;
  const [touched, setTouched] = useState(false);
  const error = touched ? parts.errorOf(part.name) : undefined;
  return (
    <div className="fr-fieldset__element">
      <div className={`fr-input-group${error ? " fr-input-group--error" : ""}`}>
        <label className="fr-label" htmlFor={id}>
          {part.label}
        </label>
        <PartInput
          id={id}
          part={part}
          value={parts.values[part.name] ?? ""}
          error={error}
          describedBy={errorId}
          onEdit={onEdit}
          onBlur={() => setTouched(true)}
        />
        <PartMessages error={error} errorId={errorId} />
      </div>
    </div>
  );
}

function PartInput({
  id,
  part,
  value,
  error,
  describedBy,
  onEdit,
  onBlur,
}: {
  readonly id: string;
  readonly part: TypedPart;
  readonly value: string;
  readonly error: string | undefined;
  readonly describedBy: string;
  readonly onEdit: (name: string, value: string) => void;
  readonly onBlur: () => void;
}) {
  return (
    <input
      id={id}
      className={`fr-input${error ? " fr-input--error" : ""}`}
      type="text"
      value={value}
      autoComplete="off"
      spellCheck={false}
      aria-required={part.missing !== undefined}
      aria-invalid={error !== undefined}
      aria-describedby={error ? describedBy : undefined}
      onChange={(event) => onEdit(part.name, event.target.value)}
      onBlur={onBlur}
    />
  );
}

function PartMessages({
  error,
  errorId,
}: {
  readonly error: string | undefined;
  readonly errorId: string;
}) {
  if (!error) return null;
  return (
    <>
      <p id={errorId} className="fr-error-text">
        {error}
      </p>
      <p className="fr-sr-only" role="status">
        {error}
      </p>
    </>
  );
}
