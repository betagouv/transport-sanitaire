import { useId } from "react";
import type { Strict, StrictMeasure } from "./cerfa.types";
import { StrictVerdict } from "./strict-verdict.vo";

type Props = {
  readonly strict: Strict;
  readonly text: string;
  readonly measured: StrictMeasure;
  readonly onEdit: (text: string) => void;
  readonly onValidate: () => void;
};

export function StrictTextEditor({ onValidate, ...cell }: Props) {
  return (
    <div className="fr-mb-3w">
      <Cell {...cell} />
      <button
        type="button"
        className="fr-btn"
        disabled={
          !StrictVerdict.of(cell.strict, cell.text, cell.measured).valid
        }
        onClick={onValidate}
      >
        Valider
      </button>
    </div>
  );
}

function Cell({ strict, text, measured, onEdit }: Omit<Props, "onValidate">) {
  const id = useId();
  const [counter, error] = [`${id}-compteur`, `${id}-erreur`];
  const { valid } = StrictVerdict.of(strict, text, measured);
  return (
    <div className={`fr-input-group${valid ? "" : " fr-input-group--error"}`}>
      <label className="fr-label" htmlFor={id}>
        {strict.label}
      </label>
      <textarea
        id={id}
        className={`fr-input${valid ? "" : " fr-input--error"}`}
        rows={strict.oneLine ? 2 : 4}
        value={text}
        aria-invalid={!valid}
        aria-describedby={valid ? counter : `${error} ${counter}`}
        onChange={(event) => onEdit(event.target.value)}
      />
      <MeasureOf {...{ strict, text, measured }} ids={{ counter, error }} />
    </div>
  );
}

function MeasureOf({
  strict,
  text,
  measured,
  ids: { counter, error },
}: Pick<Props, "strict" | "text" | "measured"> & {
  ids: { counter: string; error: string };
}) {
  const { valid, message } = StrictVerdict.of(strict, text, measured);
  return (
    <>
      <p
        id={counter}
        className={`fr-message ${valid ? "fr-message--info" : "fr-message--error"}`}
      >
        {Array.from(text).length} / {measured.maximum} caractères
      </p>
      {message && (
        <p id={error} className="fr-error-text">
          {message}
        </p>
      )}
      <p className="fr-sr-only" role="status">
        {message ?? "Le texte tient sur le document."}
      </p>
    </>
  );
}
