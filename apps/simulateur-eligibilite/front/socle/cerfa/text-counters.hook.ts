import type { CerfaDto } from "../../../core/socle/cerfa";
import type { Cerfa } from "./cerfa.types";
import { useMeasure } from "./measure.hook";
import { StrictEntriesService } from "./strict-entries.service";
import { StrictVerdict } from "./strict-verdict.vo";

type TextCounter = {
  readonly text: string;
  readonly error?: string;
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
  const measure = useMeasure(cerfa, Object.keys(measured).some(counted));
  return (question, text) => {
    const found = counted(question);
    if (!found || !measure) return undefined;
    const measuredText = measure(found.entry, text);
    const strict = { ...found.strict, requiredMessage: undefined };
    return {
      text: `${Array.from(text).length} / ${measuredText.maximum} caractères`,
      error: StrictVerdict.of(strict, text, measuredText).message,
    };
  };
}
