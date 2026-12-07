// Le parcours du simulateur : un questionnaire, son résultat, puis, si la
// préconisation donne un cerfa, un second questionnaire et son résultat. La
// simulation dit l'étape (`core/socle/simulation/`) ; chaque écran affiche la
// sienne, et donne la simulation que ses boutons ouvrent.
//
// Depuis le premier résultat, « Précédent » rouvre le questionnaire. L'action
// principale verrouille : la préconisation est figée, et le second
// questionnaire ne repose aucune question d'avant.
//
// L'adresse de la page suit la position de la simulation, et le bouton Retour
// du navigateur y revient (`follow-the-address.hook.ts`).

import { type ComponentType, type ReactNode, useState } from "react";
import { CerfaDtoService } from "../../../core/socle/cerfa";
import type { Answers } from "../../../core/socle/questionnaire-engine";
import { Simulation } from "../../../core/socle/simulation";
import {
  JourneyProvider,
  useAldResultReached,
  useNewSimulation,
  useRecordTheJourney,
} from "../analytics";
import {
  type BoundCerfa,
  StrictTextReview,
  useStrictTextsReview,
  useTextCounters,
} from "../cerfa";
import type { Model } from "../model.types";
import {
  type ClosingOf,
  type DebugTraceProps,
  QuestionnaireForm,
} from "../questionnaire";
import { AldPathwayService } from "./ald-pathway.service";
import { useFollowTheAddress } from "./follow-the-address.hook";
import { BoundCerfaService } from "./screens/bound-cerfa.service";
import { CerfaScreen } from "./screens/CerfaScreen";
import { ResultatScreen } from "./screens/ResultatScreen";

type Props = {
  /** La version du modèle que le parcours déroule. */
  model: Model;
  onNewSimulation: () => void;
  // Seed : pré-remplit le parcours, qui s'ouvre là où ses réponses mènent.
  seedAnswers?: Answers | null;
  // L'encadré des developer tools, rendu tel quel sous le questionnaire. `App`
  // le compose. Absent sur un build de production.
  developerToolsPanel?: ReactNode;
  // La trace de debug, rendue sous le questionnaire et sous les résultats. Même
  // garde que l'encadré. C'est un composant, pas du contenu composé : le
  // simulateur lui passe l'état vivant du questionnaire, qu'`App` n'a pas.
  DebugTrace?: ComponentType<DebugTraceProps>;
};

/** Ce qu'un écran du parcours reçoit : la simulation, et où la mener. */
export type ScreenProps = {
  model: Model;
  simulation: Simulation;
  onChange: (simulation: Simulation) => void;
  DebugTrace?: ComponentType<DebugTraceProps>;
  onRestart: () => void;
};

export function Simulateur({
  model,
  onNewSimulation,
  seedAnswers = null,
  developerToolsPanel,
  DebugTrace,
}: Props) {
  const [simulation, setSimulation] = useSimulation(model, seedAnswers);
  const journey = useRecordTheJourney(model, simulation, seedAnswers !== null);
  const screen: ScreenProps = {
    model,
    simulation,
    onChange: setSimulation,
    DebugTrace,
    onRestart: useNewSimulation(journey, onNewSimulation),
  };
  return (
    <JourneyProvider value={journey}>
      <Stage screen={screen} developerToolsPanel={developerToolsPanel} />
    </JourneyProvider>
  );
}

// ---- implémentation ----

// L'écran de l'étape où en est la simulation.
function Stage({
  screen,
  developerToolsPanel,
}: {
  screen: ScreenProps;
  developerToolsPanel: ReactNode;
}) {
  const { simulation } = screen;
  switch (simulation.stage.name) {
    case "questionnaire":
      return (
        <>
          <FirstQuestionnaire {...screen} />
          {developerToolsPanel}
        </>
      );
    case "resultat":
      return <ResultatScreen {...screen} />;
    case "complement":
      return <SecondQuestionnaire {...screen} />;
    default:
      return (
        <CerfaScreen {...screen} completedAt={simulation.stage.completedAt} />
      );
  }
}

// La simulation du parcours, au départ ou sur la seed, que l'adresse de la
// page suit.
function useSimulation(model: Model, seedAnswers: Answers | null) {
  const [simulation, setSimulation] = useState(() =>
    seedAnswers
      ? Simulation.resume(model.core, seedAnswers)
      : Simulation.start(model.core),
  );
  useFollowTheAddress(simulation, setSimulation);
  return [simulation, setSimulation] as const;
}

// Le stepper annonce une partie de plus que celles-ci : tant que rien n'est
// décidé, le cerfa reste possible. Arriver au résultat envoie l'indicateur ALD.
function FirstQuestionnaire({
  model,
  simulation,
  onChange,
  DebugTrace,
  onRestart,
}: ScreenProps) {
  const parts = model.core.questionnaire;
  const aldResultReached = useAldResultReached();
  return (
    <QuestionnaireForm
      parts={parts}
      partCount={parts.length + 1}
      simulation={simulation}
      counted
      endLabel="Voir le résultat"
      onRestart={onRestart}
      DebugTrace={DebugTrace}
      onChange={(next) => {
        const pathway =
          next.stage.name === "resultat"
            ? new AldPathwayService(model).of(next)
            : null;
        if (pathway) aldResultReached(pathway.verdict, pathway.questions);
        onChange(next);
      }}
    />
  );
}

// Le second questionnaire n'est pas compté par la mesure d'audience : seul le
// journal le suit. Sa dernière page se clôt sur les textes du cerfa à relire.
function SecondQuestionnaire({
  model,
  simulation,
  onChange,
  DebugTrace,
  onRestart,
}: ScreenProps) {
  const partsBefore = model.core.questionnaire.length;
  const bound = BoundCerfaService.of(
    model,
    simulation.resultContext(new Date()),
  );
  const counterOf = useTextCounters(
    bound?.cerfa ?? null,
    model.core.cerfa.measured ?? {},
  );
  const review = useReviewBeforeTheCerfa(bound, simulation);
  return (
    <QuestionnaireForm
      parts={[model.core.complement]}
      counterOf={counterOf}
      closingOf={review.closingOf}
      partsBefore={partsBefore}
      partCount={partsBefore + 1}
      simulation={simulation}
      counted={false}
      endLabel={review.wanted ? "Suivant" : "Terminer"}
      onRestart={onRestart}
      DebugTrace={DebugTrace}
      onChange={onChange}
    />
  );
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
