import { Input } from "@codegouvfr/react-dsfr/Input";
import { ErrorLines } from "./ErrorLines";

type Props = {
  id: string;
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  errors?: readonly string[];
  lead?: boolean;
  maxLength?: number;
};

export function TextField(props: Props) {
  return (
    <Input
      label={props.label}
      hintText={props.hint}
      state={props.errors?.length ? "error" : "default"}
      stateRelatedMessage={
        props.errors?.length ? <ErrorLines errors={props.errors} /> : undefined
      }
      classes={{ label: props.lead ? "fr-text--lead" : undefined }}
      nativeInputProps={{
        id: props.id,
        name: props.id,
        type: "text",
        value: props.value,
        maxLength: props.maxLength,
        onChange: (e) => props.onChange(e.target.value),
      }}
    />
  );
}
