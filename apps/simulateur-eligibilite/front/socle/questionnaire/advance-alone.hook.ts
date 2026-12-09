import { useEffect, useRef, useState } from "react";

export type AutoAdvance = {
  autoAdvances: boolean;
  onInput: () => void;
};

export function useAutoAdvance(
  page: string,
  eligible: boolean,
  hasPendingQuestions: boolean,
  next: () => void,
): AutoAdvance {
  const nextRef = useRef(next);
  nextRef.current = next;

  const [seenPage, setSeenPage] = useState(page);
  const [waitsForButton, setWaitsForButton] = useState(!hasPendingQuestions);
  if (seenPage !== page) {
    setSeenPage(page);
    setWaitsForButton(!hasPendingQuestions);
  }

  const autoAdvances = eligible && !waitsForButton;
  const triggered = autoAdvances && !hasPendingQuestions;
  useEffect(() => {
    if (!triggered) return;
    const timer = setTimeout(() => nextRef.current(), DELAY_MS);
    return () => clearTimeout(timer);
  }, [triggered]);

  return { autoAdvances, onInput: () => setWaitsForButton(false) };
}

const DELAY_MS = 200;
