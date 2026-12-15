import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import type { AnyCibles } from "../../../core/socle/decision-engine";
import type { SimulationModel } from "../../../core/socle/model.types";
import type {
  Answers,
  Page,
  QuestionnairePart,
} from "../../../core/socle/questionnaire-engine";
import {
  Lock,
  Preconisation,
  Simulation,
} from "../../../core/socle/simulation";
import {
  QuestionIdentifiersProvider,
  RememberedPlacements,
} from "../../../front/socle/questionnaire";
import { QuestionnaireForm } from "../../../front/socle/questionnaire/QuestionnaireForm";

type ApresVerrou = { lockedAnswers?: Answers; cibles?: AnyCibles };

export function afficher(
  pages: readonly Page[],
  apresVerrou?: ApresVerrou,
  avecIdentifiants = false,
) {
  let validees: Answers | undefined;
  let recommencements = 0;
  const core = modeleDe(pages, apresVerrou);
  const simulation = apresVerrou
    ? Simulation.afterLock(
        core,
        new Lock(
          apresVerrou.lockedAnswers ?? {},
          new Preconisation({}, apresVerrou.cibles ?? {}),
        ),
      )
    : Simulation.start(core);
  render(
    <QuestionIdentifiersProvider value={avecIdentifiants}>
      <Formulaire
        core={core}
        depart={simulation}
        onComplete={(answers) => {
          validees = answers;
        }}
        onRestart={() => {
          recommencements += 1;
        }}
      />
    </QuestionIdentifiersProvider>,
  );
  return {
    user: userEvent.setup(),
    reponses: () => validees,
    recommencements: () => recommencements,
  };
}

const PARTIE = { id: "partie", title: "Partie" };

function modeleDe(
  pages: readonly Page[],
  apresVerrou?: ApresVerrou,
): SimulationModel {
  const partie = { ...PARTIE, pages } as QuestionnairePart;
  return {
    preconisation: { faits: () => ({}), cibles: () => ({}), reads: new Map() },
    questionnaire: apresVerrou
      ? []
      : [partie as QuestionnairePart<never, undefined>],
    complement: apresVerrou
      ? partie
      : { id: "complement", title: "Complément", pages: [] },
    seeds: async () => [],
  };
}

function Formulaire({
  core,
  depart,
  onComplete,
  onRestart,
}: {
  core: SimulationModel;
  depart: Simulation;
  onComplete: (answers: Answers) => void;
  onRestart: () => void;
}) {
  const [simulation, setSimulation] = useState(depart);
  const [placements] = useState(() => new RememberedPlacements());
  const parts =
    "locked" in simulation.stage ? [core.complement] : core.questionnaire;
  return (
    <QuestionnaireForm
      parts={parts}
      partCount={1}
      endLabel="Terminer"
      counted={false}
      placements={placements}
      onRestart={onRestart}
      simulation={simulation}
      onChange={(next) => {
        if (next.stage.name !== simulation.stage.name) onComplete(next.answers);
        else setSimulation(next);
      }}
    />
  );
}
