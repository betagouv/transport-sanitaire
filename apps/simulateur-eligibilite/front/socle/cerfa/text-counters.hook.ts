import type { CerfaDto } from "../../../core/socle/cerfa";
import type { Cerfa } from "./cerfa.types";
import { useMeasureAttempt } from "./measure.hook";
import { StrictEntriesService } from "./strict-entries.service";
import { StrictVerdict } from "./strict-verdict.vo";

type TextCounter = {
  readonly text?: string;
  readonly error?: string;
  readonly pending?: boolean;
  readonly retry?: () => void;
};

type NoCounter = undefined;

type CounterOf = (question: string, text: string) => TextCounter | NoCounter;

export function useTextCounters(
  cerfa: Cerfa<CerfaDto> | null,
  measured: Readonly<Record<string, string>>,
): CounterOf {
  const entries = cerfa ? StrictEntriesService.of(cerfa) : [];
  const counted = (question: string) =>
    entries.find(({ entry }) => entry === measured[question]);
  const { measure, failed, retry } = useMeasureAttempt(
    cerfa,
    Object.keys(measured).some(counted),
  );
  return (question, text) => {
    const found = counted(question);
    if (!found) return undefined;
    if (!measure)
      return failed
        ? {
            error:
              "Un problème technique empêche de continuer. Votre texte est conservé.",
            retry,
          }
        : { pending: true };
    const measuredText = measure(found.entry, text);
    const strict = { ...found.strict, requiredMessage: undefined };
    return {
      text: `${Array.from(text).length} / ${measuredText.maximum} caractères`,
      error: StrictVerdict.of(strict, text, measuredText).message,
    };
  };
}
