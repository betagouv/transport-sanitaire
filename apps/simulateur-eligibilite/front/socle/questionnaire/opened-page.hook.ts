// La page ouverte du questionnaire à l'écran : son brouillon, la question qui
// y prend le focus, et si l'on a tenté de la quitter. Une autre simulation,
// qu'un bouton ou l'adresse de la page l'ouvre, repart de ses réponses
// validées, et du brouillon qu'elle retrouve au retour d'une correction.

import { useState } from "react";
import type { Answers } from "../../../core/socle/questionnaire-engine";
import type { Simulation } from "../../../core/socle/simulation";
import { DraftAnAnswerService } from "./draft-an-answer.service";

/** Mène à cette simulation, et y donne le focus à cette question. */
export type Move = (next: Simulation, focus?: string) => void;

export function useOpenedPage(
  simulation: Simulation,
  onChange: (simulation: Simulation) => void,
) {
  const draftOn = (opened: Simulation) =>
    DraftAnAnswerService.draftOf(opened.page, {
      ...opened.answers,
      ...opened.restoredDraft,
    });
  const [opened, setOpened] = useState(simulation);
  const [draft, setDraft] = useState<Answers>(() => draftOn(simulation));
  const [focus, setFocus] = useState<{ on: Simulation; question: string }>();
  const [checkedOn, setCheckedOn] = useState<Simulation>();
  // Le brouillon de la nouvelle page vaut dès ce rendu : ce qui suit le lit.
  let shown = draft;
  if (opened !== simulation) {
    shown = draftOn(simulation);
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
