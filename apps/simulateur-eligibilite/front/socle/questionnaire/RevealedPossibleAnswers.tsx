import type { AskedQuestion } from "../../../core/socle/questionnaire-engine";
import { LoneCheckbox } from "../ui";

type MultipleChoice = Extract<AskedQuestion, { kind: "multiple choice" }>;
type RevealedOption = MultipleChoice["revealedPossibleAnswers"][number];
type Group = {
  readonly action: string;
  readonly options: readonly RevealedOption[];
};

type Props = {
  question: MultipleChoice;
  values: readonly string[];
  onReveal: (action: string, open: boolean) => void;
  onChange: (values: readonly string[]) => void;
};

export function RevealedPossibleAnswers(props: Props) {
  const { question } = props;
  return (
    <>
      {groupsOf(question).map((group, rank) => (
        <RevealedGroup
          key={group.action}
          {...props}
          group={group}
          controlsId={`${question.id}-reveal-${rank}`}
        />
      ))}
    </>
  );
}

function RevealedGroup({
  question,
  values,
  onReveal,
  onChange,
  group,
  controlsId,
}: Props & { group: Group; controlsId: string }) {
  const open = question.openedReveals.includes(group.action);
  return (
    <div className="socle-reveal">
      <button
        type="button"
        className="fr-btn fr-btn--tertiary-no-outline fr-btn--sm"
        aria-expanded={open}
        aria-controls={controlsId}
        onClick={() => onReveal(group.action, !open)}
      >
        {group.action}
      </button>
      <div id={controlsId}>
        {open &&
          group.options.map((option) => (
            <LoneCheckbox
              key={option.value}
              id={`${question.id}-reveal-${option.value}`}
              label={option.label}
              checked={values.includes(option.value)}
              onChange={(checked) =>
                onChange(toggled(question, values, option.value, checked))
              }
            />
          ))}
      </div>
    </div>
  );
}

function groupsOf(question: MultipleChoice): readonly Group[] {
  const groups: Group[] = [];
  for (const option of question.revealedPossibleAnswers) {
    const action = option.revealedBy;
    if (action === undefined) continue;
    const found = groups.find((group) => group.action === action);
    if (found)
      groups[groups.indexOf(found)] = {
        ...found,
        options: [...found.options, option],
      };
    else groups.push({ action, options: [option] });
  }
  return groups;
}

function toggled(
  question: MultipleChoice,
  values: readonly string[],
  value: string,
  checked: boolean,
): readonly string[] {
  if (!checked) return values.filter((candidate) => candidate !== value);
  const exclusive = question.exclusivePossibleAnswer?.value;
  const clashes = question.incompatiblePossibleAnswers.filter(
    ({ values: pair }) =>
      pair.includes(value) &&
      pair.some((other) => other !== value && values.includes(other)),
  );
  const unchecked = [exclusive, ...clashes.flatMap(({ values: pair }) => pair)];
  return [
    ...values.filter((candidate) => !unchecked.includes(candidate)),
    value,
  ];
}
