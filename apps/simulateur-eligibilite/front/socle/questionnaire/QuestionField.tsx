import { type ReactNode, useState } from "react";
import {
  Address,
  type Answer,
  type AnswerProblem,
  type AskedQuestion,
  type Unanswered,
} from "../../../core/socle/questionnaire-engine";

import {
  AddressField,
  CheckboxField,
  DateField,
  LoneCheckbox,
  NumberField,
  RadioField,
  Reminder,
  SelectField,
  TextAreaField,
  TextField,
} from "../ui";

import { LabelAQuestionService } from "./label-a-question.service";
import { LayOutAnAddressService } from "./lay-out-an-address.service";
import { useQuestionIdentifiers } from "./question-identifiers.hook";
import { RevealedPossibleAnswers } from "./RevealedPossibleAnswers";
import { WordAProblemService } from "./word-a-problem.service";
import "./question-field.css";

type Props = {
  question: AskedQuestion;
  answer: Answer | Unanswered;
  onChange: (answer: Answer | Unanswered) => void;
  onReveal?: (action: string, open: boolean) => void;
  errors?: readonly string[];
  below?: (possibleAnswer?: string) => ReactNode;
  counter?: string;
  after?: ReactNode;
};

export function QuestionField(props: Props) {
  const { question } = props;
  const showQuestionIds = useQuestionIdentifiers();
  const label = showQuestionIds
    ? `${question.id} ${question.label}`
    : question.label;
  return (
    <div
      className="fr-form-group socle-question"
      data-question={props.question.id}
    >
      <Reminder reminder={props.question.reminder} />
      {render({
        ...props,
        label: LabelAQuestionService.displayedLabel(
          label,
          question.optional && question.showsOptionalMention,
        ),
      })}
      {props.after}
    </div>
  );
}

type Asked<Kind extends AskedQuestion["kind"]> = Extract<
  AskedQuestion,
  { kind: Kind }
>;
type AddressQuestion = Asked<"address">;
type NumberQuestion = Asked<"number">;
type DateQuestion = Asked<"date" | "datetime">;
type CheckboxQuestion = Asked<"checkbox">;
type SingleChoice = Asked<"single choice">;
type MultipleChoice = Asked<"multiple choice">;

type FieldProps = Props & { label: string };

function common({ question, label, errors }: FieldProps) {
  return {
    id: question.id,
    label,
    hint: question.hint,
    errors,
    lead: true,
  };
}

function render(props: FieldProps) {
  const { question } = props;
  switch (question.kind) {
    case "single choice":
      return <SingleChoiceField {...props} question={question} />;
    case "multiple choice":
      return <MultipleChoiceField {...props} question={question} />;
    case "checkbox":
      return <SingleCheckboxField {...props} question={question} />;
    case "address":
      return <AddressQuestionField {...props} question={question} />;
    case "number":
      return <NumberQuestionField {...props} question={question} />;
    case "date":
    case "datetime":
      return <DateQuestionField {...props} question={question} />;
    case "long text":
      return <TextAreaField {...text(props)} counter={props.counter} />;
    default:
      return <TextField {...text(props)} />;
  }
}

function AddressQuestionField(
  props: FieldProps & { question: AddressQuestion },
) {
  const { question, onChange } = props;
  const address = Address.of(props.answer);
  const problems = address ? question.fieldProblems(address) : {};
  const failing = Object.keys(problems).length > 0;
  return (
    <AddressField
      {...common(props)}
      errors={failing ? [] : props.errors}
      fields={LayOutAnAddressService.displayedFields(question).map((field) => {
        const problem = problems[field.name];
        return {
          ...field,
          value: address?.field(field.name) ?? "",
          error: problem && WordAProblemService.messageOf(problem),
        };
      })}
      onChange={(name, text) =>
        onChange((address ?? Address.empty()).withField(name, text)?.toJSON())
      }
    />
  );
}

function NumberQuestionField(props: FieldProps & { question: NumberQuestion }) {
  const { question, answer, onChange } = props;
  return (
    <NumberField
      {...common(props)}
      min={question.min}
      max={question.max}
      integer={question.integer}
      unit={question.unit}
      value={typeof answer === "number" ? answer : undefined}
      onChange={onChange}
    />
  );
}

function DateQuestionField(props: FieldProps & { question: DateQuestion }) {
  const { question } = props;
  const [unreadable, setUnreadable] = useState(false);
  const errors = unreadable
    ? [WordAProblemService.messageOf(INVALID_DATE)]
    : props.errors;
  return (
    <DateField
      {...text({ ...props, errors })}
      withTime={question.kind === "datetime"}
      min={question.min}
      max={question.max}
      onBadInput={setUnreadable}
    />
  );
}

function SingleChoiceField(props: FieldProps & { question: SingleChoice }) {
  const { question, answer, onChange } = props;
  const value = typeof answer === "string" ? answer : undefined;
  if (question.dropdown)
    return (
      <SelectField
        {...common(props)}
        placeholder="Sélectionnez une option"
        options={question.possibleAnswers}
        value={value ?? ""}
        onChange={onChange}
        below={value !== undefined && props.below?.(value)}
      />
    );
  return (
    <RadioField
      {...common(props)}
      boldLabels={question.boldLabels}
      clearable={question.clearable}
      options={question.possibleAnswers.map((possibleAnswer) => ({
        ...possibleAnswer,
        below: possibleAnswer.value === value && props.below?.(value),
      }))}
      value={value}
      onChange={onChange}
    />
  );
}

function MultipleChoiceField(props: FieldProps & { question: MultipleChoice }) {
  const { question, answer, onChange } = props;
  const values = Array.isArray(answer) ? answer : [];
  return (
    <>
      <CheckboxField
        {...common(props)}
        options={question.possibleAnswers.map((possibleAnswer) => ({
          ...possibleAnswer,
          below: props.below?.(possibleAnswer.value),
        }))}
        exclusiveOption={question.exclusivePossibleAnswer}
        incompatibleOptions={question.incompatiblePossibleAnswers}
        values={values}
        onChange={(values) => onChange(values.length > 0 ? values : undefined)}
      />
      {props.onReveal && (
        <RevealedPossibleAnswers
          question={question}
          values={values}
          onReveal={props.onReveal}
          onChange={(values) =>
            onChange(values.length > 0 ? values : undefined)
          }
        />
      )}
    </>
  );
}

function SingleCheckboxField(
  props: FieldProps & { question: CheckboxQuestion },
) {
  const { question, answer, onChange } = props;
  const below = answer === true && props.below?.();
  if (question.box === undefined)
    return (
      <LoneCheckbox
        {...common(props)}
        checked={answer === true}
        onChange={onChange}
        below={below}
      />
    );
  return (
    <CheckboxField
      {...common(props)}
      options={[{ value: CHECKED, label: question.box, below }]}
      values={answer === true ? [CHECKED] : []}
      onChange={(values) => onChange(values.includes(CHECKED))}
    />
  );
}

const CHECKED = "coche";

const INVALID_DATE: AnswerProblem = { kind: "invalid date" };

function text(props: FieldProps) {
  return {
    ...common(props),
    value: typeof props.answer === "string" ? props.answer : "",
    onChange: (value: string) => props.onChange(value || undefined),
  };
}
