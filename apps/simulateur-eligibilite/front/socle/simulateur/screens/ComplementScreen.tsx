// Le second questionnaire, celui du complément. La mesure d'audience ne le
// compte pas : seul le journal le suit. Sa dernière page se clôt sur les
// textes du cerfa à relire, puis sur le document qui se prépare : la valider
// ne mène au cerfa qu'une fois son PDF prêt (`document-preparation.hook.ts`).

import { CerfaDtoService } from "../../../../core/socle/cerfa";
import type { Simulation } from "../../../../core/socle/simulation";
import {
  type BoundCerfa,
  StrictTextReview,
  useStrictTextsReview,
  useTextCounters,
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

// ---- implémentation ----

// Ce qui clôt le complément : les textes à relire, puis le document qui se
// prépare. `wanted` : le cerfa a des textes à relire.
function useClosing(
  bound: BoundCerfa | null,
  simulation: Simulation,
  preparation: DocumentPreparation,
): { wanted: boolean; closingOf: ClosingOf } {
  const review = useReviewBeforeTheCerfa(bound, simulation);
  return {
    wanted: review.wanted,
    closingOf: waitingForTheDocument(review.closingOf, preparation, simulation),
  };
}

// `closingOf`, avec ce que la préparation dit du document : il se génère, et
// la page se fige ; ou sa génération a raté. Une préparation ne vaut que pour
// les saisies qui l'ont lancée : dès qu'elles changent, son échec ne se dit
// plus, et « Suivant » en lance une autre. Sans préparation, la clôture reste
// la même, ou reste absente.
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

// Deux simulations donnent le même document : mêmes réponses, mêmes textes
// validés. Le jour du cerfa ne compte pas.
function sameDocument(one: Simulation, other: Simulation): boolean {
  const content = (simulation: Simulation) =>
    JSON.stringify([simulation.answers, simulation.edits.accepted]);
  return content(one) === content(other);
}

// Les textes du cerfa à relire, sous la dernière page du complément : lus sur
// les réponses de cette page, brouillon compris, car le texte en dépend. Un
// texte qui déborde, ou qui n'est pas mesuré, retient « Suivant », qui garde
// alors ce nom sur la dernière page. Ce que le prescripteur a saisi devient
// son texte validé, même vide ; un texte qu'il n'a pas touché reste composé.
function useReviewBeforeTheCerfa(
  bound: BoundCerfa | null,
  simulation: Simulation,
): { wanted: boolean; closingOf: ClosingOf } {
  const texts = useStrictTextsReview(bound?.cerfa ?? null, simulation);
  const closingOf: ClosingOf = (draft) => {
    const validated = simulation.validate(draft);
    if (validated.stage.name !== "cerfa") return undefined;
    const context = validated.resultContext(validated.stage.completedAt);
    const dto = bound && CerfaDtoService.from(bound.mapping, context);
    const review = dto && texts.of(dto, simulation.edits.accepted);
    if (!review) return undefined;
    return {
      below: review.texts.map(({ entry, ...text }) => (
        <StrictTextReview key={entry} {...text} />
      )),
      blocked: review.blocked,
      commit: (done) =>
        done.withEdits(
          Object.entries(review.typed).reduce(
            (edits, [entry, text]) => edits.draft(entry, text).accept(entry),
            done.edits,
          ),
        ),
    };
  };
  return { wanted: texts.wanted, closingOf };
}
