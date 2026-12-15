import { useState } from "react";
import type { Answers } from "../../../core/socle/questionnaire-engine";
import type { ScenarioReplay, Seed } from "../../../core/socle/simulation";
import type { Structure } from "../rattachement";

type Screen = "rattachement" | "seeds" | "simulateur";

export type Navigation = {
  screen: Screen;
  seedAnswers: Answers | null;
  replay: ScenarioReplay | null;
  simulationNumber: number;
  structure: Structure | null;
  rattacher: (structure: Structure | null) => void;
  openSeed: (seed: Seed) => void;
  openReplay: (replay: ScenarioReplay) => void;
  openSeeds: () => void;
  closeTool: () => void;
  restart: () => void;
};

export function useNavigation(): Navigation {
  const [state, setState] = useState<State>({
    screen: "rattachement",
    seedAnswers: null,
    replay: null,
    simulationNumber: 0,
    structure: null,
  });
  const patch = (partial: Partial<State>) =>
    setState((current) => ({ ...current, ...partial }));

  return { ...state, ...actions(state, patch) };
}

type State = Pick<
  Navigation,
  "screen" | "seedAnswers" | "replay" | "simulationNumber" | "structure"
>;

function actions(
  state: State,
  patch: (partial: Partial<State>) => void,
): Omit<Navigation, keyof State> {
  return {
    rattacher: (structure) => patch({ screen: "simulateur", structure }),
    openSeed: (seed) =>
      patch({
        screen: "simulateur",
        seedAnswers: seed.answers,
        replay: null,
        simulationNumber: state.simulationNumber + 1,
      }),
    openReplay: (replay) =>
      patch({
        screen: "simulateur",
        seedAnswers: null,
        replay,
        simulationNumber: state.simulationNumber + 1,
      }),
    openSeeds: () => patch({ screen: "seeds" }),
    closeTool: () => patch({ screen: "simulateur" }),
    restart: () =>
      patch({
        screen: "simulateur",
        seedAnswers: null,
        replay: null,
        simulationNumber: state.simulationNumber + 1,
      }),
  };
}
