import { type ChangeEvent, useState } from "react";
import { type Choice, ChoiceFieldset, type Message } from "./ChoiceFieldset";

type Option = Omit<Choice, "input">;

type Props = {
  id: string;
  label: string;
  hint?: string;
  options: readonly Option[];
  exclusiveOption?: Option;
  incompatibleOptions?: ReadonlyArray<{
    values: readonly [string, string];
    explanation: string;
  }>;
  values: readonly string[];
  onChange: (values: readonly string[]) => void;
  errors?: readonly string[];
  lead?: boolean;
};

export function CheckboxField(props: Props) {
  const [explanation, setExplanation] = useState<string>();
  const toggle = (value: string, checked: boolean) => {
    const after = afterToggle(props, value, checked);
    setExplanation(after.explanation);
    props.onChange(after.values);
  };
  return (
    <ChoiceFieldset
      id={props.id}
      type="checkbox"
      legend={props.label}
      hint={props.hint}
      lead={props.lead}
      message={message(props.errors, explanation)}
      choices={checkboxes(props, toggle)}
    />
  );
}

type Toggled = { values: readonly string[]; explanation?: string };

type NoMessage = undefined;

function message(
  errors: readonly string[] = [],
  explanation?: string,
): Message | NoMessage {
  if (errors.length > 0) return { state: "error", texts: errors };
  if (explanation) return { state: "info", texts: [explanation] };
  return undefined;
}

function checkboxes(
  props: Props,
  toggle: (value: string, checked: boolean) => void,
): Choice[] {
  const options = props.exclusiveOption
    ? [...props.options, props.exclusiveOption]
    : props.options;
  return options.map((option) => ({
    ...option,
    input: {
      name: `${props.id}-${option.value}`,
      checked: props.values.includes(option.value),
      onChange: (e: ChangeEvent<HTMLInputElement>) =>
        toggle(option.value, e.target.checked),
    },
  }));
}

function afterToggle(props: Props, value: string, checked: boolean): Toggled {
  const exclusive = props.exclusiveOption?.value;
  if (!checked) return { values: props.values.filter((v) => v !== value) };
  if (value === exclusive) return { values: [value] };
  const clashes = (props.incompatibleOptions ?? []).filter(
    ({ values }) =>
      values.includes(value) &&
      values.some((other) => other !== value && props.values.includes(other)),
  );
  const unchecked = [exclusive, ...clashes.flatMap(({ values }) => values)];
  return {
    values: [...props.values.filter((v) => !unchecked.includes(v)), value],
    explanation: clashes[0]?.explanation,
  };
}
