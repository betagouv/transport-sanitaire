import { Input } from "@codegouvfr/react-dsfr/Input";
import { ErrorLines } from "./ErrorLines";

type Props = {
  id: string;
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  errors?: readonly string[];
  counter?: string;
  lead?: boolean;
};

export function TextAreaField(props: Props) {
  const errors = props.errors ?? [];
  const lines = props.counter ? [...errors, props.counter] : errors;
  return (
    <Input
      textArea
      label={props.label}
      hintText={props.hint}
      state={errors.length ? "error" : lines.length ? "info" : "default"}
      stateRelatedMessage={
        lines.length ? <ErrorLines errors={lines} /> : undefined
      }
      classes={{ label: props.lead ? "fr-text--lead" : undefined }}
      nativeTextAreaProps={{
        id: props.id,
        name: props.id,
        rows: 4,
        value: props.value,
        onChange: (e) => props.onChange(e.target.value),
      }}
    />
  );
}
