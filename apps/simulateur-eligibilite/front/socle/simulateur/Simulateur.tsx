// Le parcours du simulateur : un questionnaire, son résultat, puis, si la
// préconisation donne un cerfa, un second questionnaire et son résultat. La
// simulation dit l'étape (`core/socle/simulation/`) ; chaque écran affiche la
// sienne, et donne la simulation que ses boutons ouvrent.
//
// Depuis le premier résultat, « Précédent » rouvre le questionnaire. L'action
// principale verrouille : la préconisation est figée, et le second
// questionnaire ne repose aucune question d'avant.
//
// Le résultat du cerfa ne s'ouvre qu'avec son PDF prêt : la dernière page du
// complément le prépare, et attend (`document-preparation.hook.ts`). Tant qu'il
// se génère, ou après un échec, la simulation reste au complément. Des
// réponses de seed qui mènent au cerfa s'ouvrent de même sur cette page, qui
// prépare leur document.
//
// L'adresse de la page suit la position de la simulation, et le bouton Retour
// du navigateur y revient (`follow-the-address.hook.ts`).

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
  // Les placements des pages validées, pour toute la simulation : un retour
  // depuis un résultat rouvre les panneaux à la même place.
  placements: RememberedPlacements;
};

export function Simulateur({
  model,
  onNewSimulation,
  seedAnswers = null,
  developerToolsPanel,
  DebugTrace,
}: Props) {
  const { simulation, setSimulation, arriving } = useSimulation(
    model,
    seedAnswers,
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
      <Stage
        screen={screen}
        arriving={arriving}
        developerToolsPanel={developerToolsPanel}
      />
    </JourneyProvider>
  );
}

// ---- implémentation ----

// Une simulation au cerfa que la seed ouvre : son document reste à préparer.
type Arriving = Simulation | undefined;

// Le PDF remis au résultat du cerfa, pour la simulation qu'il a ouverte.
type Handed = { readonly to: Simulation; readonly pdf: GeneratedCerfa };

// L'écran de l'étape où en est la simulation. Le PDF que le complément a
// préparé passe au résultat du cerfa, pour cette simulation seulement.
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

// La simulation du parcours, au départ ou sur la seed, que l'adresse de la
// page suit. Une seed qui mène au cerfa s'ouvre sur la dernière page du
// complément : son document reste à préparer (`arriving`).
function useSimulation(model: Model, seedAnswers: Answers | null) {
  const [{ opened, arriving }] = useState(() => {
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

// Le document de la seed se prépare dès l'ouverture, une fois.
function useArrival(arriving: Arriving, prepare: (target: Simulation) => void) {
  // biome-ignore lint/correctness/useExhaustiveDependencies: une préparation à l'ouverture
  useEffect(() => {
    if (arriving) prepare(arriving);
  }, []);
}

// Le stepper annonce une partie de plus que celles-ci : tant que rien n'est
// décidé, le cerfa reste possible. Rouvert depuis un résultat sans complétion,
// tant que les réponses validées y mènent, il annonce ce que ce résultat a
// annoncé (`completion.service.ts`) ; au premier passage, rien n'est complet
// avant le résultat. Arriver au résultat envoie l'indicateur ALD.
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
