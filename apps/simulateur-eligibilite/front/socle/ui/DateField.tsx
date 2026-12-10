import { Input } from "@codegouvfr/react-dsfr/Input";
import { ErrorLines } from "./ErrorLines";

type Props = {
  id: string;
  label: string;
  hint?: string;
  withTime?: boolean;
  value: string;
  min?: string;
  max?: string;
  onChange: (value: string) => void;
  errors?: readonly string[];
  lead?: boolean;
  onBadInput?: (bad: boolean) => void;
};

export function DateField(props: Props) {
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
        style: { maxWidth: "16rem" },
        id: props.id,
        name: props.id,
        type: props.withTime ? "datetime-local" : "date",
        value: props.value,
        min: props.min,
        max: props.max,
        onChange: (e) => {
          if (!e.target.validity.badInput) props.onBadInput?.(false);
          props.onChange(e.target.value);
        },
        onBlur: (e) => props.onBadInput?.(e.target.validity.badInput),
      }}
    />
  );
}
