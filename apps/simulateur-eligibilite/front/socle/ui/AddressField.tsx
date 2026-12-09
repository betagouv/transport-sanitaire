import { Input } from "@codegouvfr/react-dsfr/Input";

type Field<Name extends string> = {
  name: Name;
  label: string;
  hint?: string;
  short?: boolean;
  sameLine?: boolean;
  value: string;
  error?: string;
};

type Props<Name extends string> = {
  id: string;
  label: string;
  hint?: string;
  errors?: readonly string[];
  fields: readonly Field<Name>[];
  onChange: (name: Name, value: string) => void;
  lead?: boolean;
};

export function AddressField<Name extends string>(props: Props<Name>) {
  const { id, fields } = props;
  const failing = props.errors !== undefined && props.errors.length > 0;
  return (
    <fieldset
      id={id}
      className={`fr-fieldset${failing ? " fr-fieldset--error" : ""}`}
      aria-labelledby={`${id}-legend`}
      aria-describedby={failing ? `${id}-messages` : undefined}
    >
      <Legend {...props} />
      {fields.map((field) => (
        <div key={field.name} className={elementClass(field)}>
          <FieldInput {...props} field={field} />
        </div>
      ))}
      {failing && <GroupMessages id={id} errors={props.errors ?? []} />}
    </fieldset>
  );
}

function Legend({
  id,
  label,
  hint,
  lead,
}: Pick<Props<string>, "id" | "label" | "hint" | "lead">) {
  return (
    <legend
      id={`${id}-legend`}
      className={`fr-fieldset__legend fr-text--regular${lead ? " fr-text--lead" : ""}`}
    >
      {label}
      {hint && <span className="fr-hint-text">{hint}</span>}
    </legend>
  );
}

function GroupMessages({
  id,
  errors,
}: {
  id: string;
  errors: readonly string[];
}) {
  return (
    <div
      className="fr-messages-group fr-fieldset__element"
      id={`${id}-messages`}
      aria-live="assertive"
    >
      {errors.map((error) => (
        <p key={error} className="fr-message fr-message--error">
          {error}
        </p>
      ))}
    </div>
  );
}

function elementClass(field: { short?: boolean; sameLine?: boolean }): string {
  if (field.sameLine)
    return "fr-fieldset__element fr-fieldset__element--inline@md fr-fieldset__element--inline-grow";
  if (field.short)
    return "fr-fieldset__element fr-fieldset__element--inline fr-fieldset__element--postal";
  return "fr-fieldset__element";
}

function FieldInput<Name extends string>({
  id,
  field,
  onChange,
}: Props<Name> & { field: Field<Name> }) {
  return (
    <Input
      label={field.label}
      hintText={field.hint}
      state={field.error ? "error" : "default"}
      stateRelatedMessage={field.error}
      nativeInputProps={{
        id: `${id}-${field.name}`,
        name: `${id}-${field.name}`,
        type: "text",
        value: field.value,
        onChange: (e) => onChange(field.name, e.target.value),
      }}
    />
  );
}
