import { useState } from "react";
import type { Answers } from "../../../core/socle/questionnaire-engine";
import type { Simulation } from "../../../core/socle/simulation";
import { DraftAnAnswerService } from "./draft-an-answer.service";

export type Move = (next: Simulation, focus?: string) => void;

export function useOpenedPage(
  simulation: Simulation,
  onChange: (simulation: Simulation) => void,
) {
  const [opened, setOpened] = useState(simulation);
  const [draft, setDraft] = useState<Answers>(() => draftOf(simulation));
  const [focus, setFocus] = useState<{ on: Simulation; question: string }>();
  const [checkedOn, setCheckedOn] = useState<Simulation>();
  let shown = draft;
  if (opened !== simulation) {
    shown = draftOf(simulation);
    setOpened(simulation);
    setDraft(shown);
  }
  const move: Move = (next, question) => {
    setFocus(question === undefined ? undefined : { on: next, question });
    onChange(next);
  };
  const focused = focus?.on === simulation ? focus.question : undefined;
  return {
    draft: shown,
    setDraft,
    focus: focused,
    move,
    checked: checkedOn === simulation,
    check: () => setCheckedOn(simulation),
  };
}

function draftOf(opened: Simulation): Answers {
  return opened.settledDraft(
    DraftAnAnswerService.draftOf(opened.page, {
      ...opened.openedActions,
      ...opened.answers,
      ...opened.restoredDraft,
    }),
  );
}
