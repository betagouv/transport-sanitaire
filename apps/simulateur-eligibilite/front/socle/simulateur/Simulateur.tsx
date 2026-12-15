import { type ComponentType, type ReactNode, useEffect, useState } from "react";
import type { Answers } from "../../../core/socle/questionnaire-engine";
import { Simulation } from "../../../core/socle/simulation";
import {
  JourneyProvider,
  useAldResultReached,
  useNewSimulation,
  useRecordTheJourney,
} from "../analytics";
import type { GeneratedCerfa } from "../cerfa";
import type { Model } from "../model.types";
import {
  type DebugTraceProps,
  QuestionIdentifiersProvider,
  QuestionnaireForm,
  RememberedPlacements,
} from "../questionnaire";
import { AldPathwayService } from "./ald-pathway.service";
import { CompletionService } from "./completion.service";
import { useDocumentPreparation } from "./document-preparation.hook";
import { useFollowTheAddress } from "./follow-the-address.hook";
import { CerfaScreen } from "./screens/CerfaScreen";
import { ComplementScreen } from "./screens/ComplementScreen";
import { ResultatScreen } from "./screens/ResultatScreen";

type Props = {
  model: Model;
  onNewSimulation: () => void;
  seedAnswers?: Answers | null;
  resumedSimulation?: Simulation;
  developerToolsPanel?: ReactNode;
  showQuestionIds?: boolean;
  DebugTrace?: ComponentType<DebugTraceProps>;
};

export type ScreenProps = {
  model: Model;
  simulation: Simulation;
  onChange: (simulation: Simulation) => void;
  DebugTrace?: ComponentType<DebugTraceProps>;
  onRestart: () => void;
  placements: RememberedPlacements;
};

export function Simulateur({
  model,
  onNewSimulation,
  seedAnswers = null,
  resumedSimulation,
  developerToolsPanel,
  showQuestionIds = false,
  DebugTrace,
}: Props) {
  const { simulation, setSimulation, arriving } = useSimulation(
    model,
    seedAnswers,
    resumedSimulation,
  );
  const journey = useRecordTheJourney(model, simulation, seedAnswers !== null);
  const [placements] = useState(() => new RememberedPlacements());
  const screen: ScreenProps = {
    model,
    simulation,
    onChange: setSimulation,
    DebugTrace,
    onRestart: useNewSimulation(journey, onNewSimulation),
    placements,
  };
  return (
    <JourneyProvider value={journey}>
      <QuestionIdentifiersProvider value={showQuestionIds}>
        <Stage
          screen={screen}
          arriving={arriving}
          developerToolsPanel={developerToolsPanel}
        />
      </QuestionIdentifiersProvider>
    </JourneyProvider>
  );
}

type Arriving = Simulation | undefined;

type Handed = { readonly to: Simulation; readonly pdf: GeneratedCerfa };

function Stage({
  screen,
  arriving,
  developerToolsPanel,
}: {
  screen: ScreenProps;
  arriving: Arriving;
  developerToolsPanel: ReactNode;
}) {
  const { simulation, model, onChange } = screen;
  const [handed, setHanded] = useState<Handed>();
  const preparation = useDocumentPreparation(model, (target, pdf) => {
    setHanded(pdf && { to: target, pdf });
    onChange(target);
  });
  useArrival(arriving, preparation.prepare);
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
      return <ComplementScreen {...screen} preparation={preparation} />;
    default:
      return (
        <CerfaScreen
          {...screen}
          completedAt={simulation.stage.completedAt}
          prepared={handed?.to === simulation ? handed.pdf : undefined}
        />
      );
  }
}

function useSimulation(
  model: Model,
  seedAnswers: Answers | null,
  resumedSimulation?: Simulation,
) {
  const [{ opened, arriving }] = useState(() => {
    if (resumedSimulation) return { opened: resumedSimulation };
    if (!seedAnswers) return { opened: Simulation.start(model.core) };
    const resumed = Simulation.resume(model.core, seedAnswers);
    return resumed.stage.name === "cerfa"
      ? { opened: resumed.reopen(), arriving: resumed }
      : { opened: resumed };
  });
  const [simulation, setSimulation] = useState(opened);
  useFollowTheAddress(simulation, setSimulation);
  return { simulation, setSimulation, arriving };
}

function useArrival(arriving: Arriving, prepare: (target: Simulation) => void) {
  // biome-ignore lint/correctness/useExhaustiveDependencies: une préparation à l'ouverture
  useEffect(() => {
    if (arriving) prepare(arriving);
  }, []);
}

function FirstQuestionnaire({
  model,
  simulation,
  onChange,
  DebugTrace,
  onRestart,
  placements,
}: ScreenProps) {
  const parts = model.core.questionnaire;
  const aldResultReached = useAldResultReached();
  return (
    <QuestionnaireForm
      parts={parts}
      partCount={
        parts.length +
        (new CompletionService(model).remainsPossible(simulation) ? 1 : 0)
      }
      simulation={simulation}
      counted
      placements={placements}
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
