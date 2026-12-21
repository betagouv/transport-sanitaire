import { type Choice, ChoiceFieldset } from "./ChoiceFieldset";

type Props = {
  id: string;
  label: string;
  hint?: string;
  options: ReadonlyArray<Omit<Choice, "input">>;
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  errors?: readonly string[];
  lead?: boolean;
  boldLabels?: boolean;
  clearable?: boolean;
};

export function RadioField(props: Props) {
  return (
    <ChoiceFieldset
      id={`fieldset-${props.id}`}
      type="radio"
      legend={props.label}
      hint={props.hint}
      lead={props.lead}
      boldLabels={props.boldLabels}
      clearable={props.clearable}
      message={
        props.errors?.length
          ? { state: "error", texts: props.errors }
          : undefined
      }
      onClear={
        props.clearable && props.value !== undefined
          ? () => props.onChange(undefined)
          : undefined
      }
      choices={radios(props)}
    />
  );
}

function radios(props: Props): Choice[] {
  return props.options.map((option) => ({
    ...option,
    input: {
      name: props.id,
      value: option.value,
      checked: props.value === option.value,
      onChange: () => props.onChange(option.value),
    },
  }));
}
