import { Input } from "@codegouvfr/react-dsfr/Input";
import { ErrorLines } from "./ErrorLines";

type Props = {
  id: string;
  label: string;
  hint?: string;
  min?: number;
  max?: number;
  integer?: boolean;
  unit?: string;
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  errors?: readonly string[];
  lead?: boolean;
};

export function NumberField(props: Props) {
  return (
    <Input
      label={props.label}
      state={props.errors?.length ? "error" : "default"}
      stateRelatedMessage={
        props.errors?.length ? <ErrorLines errors={props.errors} /> : undefined
      }
      hintText={props.hint}
      classes={{ label: props.lead ? "fr-text--lead" : undefined }}
      addon={props.unit ? <Unit unit={props.unit} /> : undefined}
      nativeInputProps={{
        id: props.id,
        name: props.id,
        type: "number",
        ...constraints(props),
        value: props.value ?? "",
        onChange: (e) => props.onChange(typedNumber(e.target.value)),
        style: { maxWidth: "16rem" },
      }}
    />
  );
}

function Unit({ unit }: { unit: string }) {
  return (
    <span
      className="fr-label"
      style={{
        whiteSpace: "nowrap",
        alignSelf: "center",
        marginLeft: "0.5rem",
      }}
    >
      {unit}
    </span>
  );
}

function constraints({ min, max, integer }: Props) {
  return {
    min,
    max,
    step: integer ? 1 : "any",
    inputMode: integer ? "numeric" : "decimal",
  } as const;
}

type Empty = undefined;

function typedNumber(input: string): number | Empty {
  return input.trim() === "" ? undefined : Number(input);
}
