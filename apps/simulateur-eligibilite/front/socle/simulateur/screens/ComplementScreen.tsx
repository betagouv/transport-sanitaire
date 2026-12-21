import { CerfaDtoService } from "../../../../core/socle/cerfa";
import type { Simulation } from "../../../../core/socle/simulation";
import {
  type BoundCerfa,
  StrictTextReview,
  type StrictTextsReview,
  TypedTextForm,
  type TypedTextsReview,
  useStrictTextsReview,
  useTextCounters,
  useTypedTexts,
} from "../../cerfa";
import { type ClosingOf, QuestionnaireForm } from "../../questionnaire";
import { DocumentWait } from "../DocumentWait";
import type { DocumentPreparation } from "../document-preparation.hook";
import type { ScreenProps } from "../Simulateur";
import { BoundCerfaService } from "./bound-cerfa.service";

export function ComplementScreen({
  model,
  simulation,
  onChange,
  DebugTrace,
  onRestart,
  placements,
  preparation,
}: ScreenProps & { preparation: DocumentPreparation }) {
  const partsBefore = model.core.questionnaire.length;
  const bound = BoundCerfaService.of(
    model,
    simulation.resultContext(new Date()),
  );
  const counterOf = useTextCounters(
    bound?.cerfa ?? null,
    model.core.cerfa.measured ?? {},
  );
  const closing = useClosing(bound, simulation, preparation);
  return (
    <QuestionnaireForm
      parts={[model.core.complement]}
      counterOf={counterOf}
      closingOf={closing.closingOf}
      partsBefore={partsBefore}
      partCount={partsBefore + 1}
      simulation={simulation}
      counted={false}
      placements={placements}
      endLabel={closing.wanted ? "Suivant" : "Terminer"}
      onRestart={onRestart}
      DebugTrace={DebugTrace}
      onChange={(next) =>
        next.stage.name === "cerfa" ? preparation.prepare(next) : onChange(next)
      }
    />
  );
}

function useClosing(
  bound: BoundCerfa | null,
  simulation: Simulation,
  preparation: DocumentPreparation,
): { wanted: boolean; closingOf: ClosingOf } {
  const review = useComplementClosing(bound, simulation);
  return {
    wanted: review.wanted,
    closingOf: waitingForTheDocument(review.closingOf, preparation, simulation),
  };
}

function waitingForTheDocument(
  closingOf: ClosingOf,
  { preparing, retry }: DocumentPreparation,
  simulation: Simulation,
): ClosingOf {
  return (draft) => {
    const closing = closingOf(draft);
    if (!preparing)
      return closing && { ...closing, after: <DocumentWait onRetry={retry} /> };
    const commit = closing?.commit ?? ((validated: Simulation) => validated);
    const next = commit(simulation.validate(draft));
    const status = sameDocument(next, preparing.target)
      ? preparing.status
      : undefined;
    return {
      below: closing?.below,
      blocked: closing?.blocked === true || status === "pending",
      frozen: status === "pending",
      after: <DocumentWait status={status} onRetry={retry} />,
      commit,
    };
  };
}

function sameDocument(one: Simulation, other: Simulation): boolean {
  const content = (simulation: Simulation) =>
    JSON.stringify([simulation.answers, simulation.edits.accepted]);
  return content(one) === content(other);
}

function useComplementClosing(
  bound: BoundCerfa | null,
  simulation: Simulation,
): { wanted: boolean; closingOf: ClosingOf } {
  const texts = useStrictTextsReview(bound?.cerfa ?? null);
  const typed = useTypedTexts(bound?.cerfa ?? null);
  const closingOf: ClosingOf = (draft) => {
    const validated = simulation.validate(draft);
    if (validated.stage.name !== "cerfa" || !bound) return undefined;
    const context = validated.resultContext(validated.stage.completedAt);
    const dto = CerfaDtoService.from(bound.mapping, context);
    const reviewed = texts.of(dto, validated.edits);
    const identity = typed.of(validated.edits);
    if (!reviewed && !identity) return undefined;
    return {
      below: closingBlocks(identity, reviewed),
      blocked: reviewed?.blocked === true || identity?.blocked === true,
      commit: committingTheClosing(identity, reviewed),
    };
  };
  return { wanted: texts.wanted || typed.wanted, closingOf };
}

function closingBlocks(
  identity: TypedTextsReview | undefined,
  reviewed: StrictTextsReview | undefined,
) {
  return (
    <>
      {identity?.blocks.map(({ entry, ...block }) => (
        <TypedTextForm key={entry} {...block} />
      ))}
      {reviewed?.texts.map(({ entry, ...text }) => (
        <StrictTextReview key={entry} {...text} />
      ))}
    </>
  );
}

function committingTheClosing(
  identity: TypedTextsReview | undefined,
  reviewed: StrictTextsReview | undefined,
): (validated: Simulation) => Simulation {
  return (validated) => {
    const withTexts = reviewed
      ? committingTheTexts(reviewed, validated)
      : validated;
    return identity
      ? withTexts.withEdits(identity.commit(withTexts.edits))
      : withTexts;
  };
}

function committingTheTexts(
  reviewed: StrictTextsReview,
  validated: Simulation,
): Simulation {
  return validated.withEdits(
    reviewed.texts
      .filter(({ entry }) => reviewed.typed[entry] !== undefined)
      .reduce(
        (edits, { entry, text, composed }) =>
          edits.draft(entry, text).accept(entry, composed),
        validated.edits,
      ),
  );
}
