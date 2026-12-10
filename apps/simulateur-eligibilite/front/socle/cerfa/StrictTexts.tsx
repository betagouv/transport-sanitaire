import type { CerfaDto } from "../../../core/socle/cerfa";
import type { Cerfa, Strict, StrictMeasure } from "./cerfa.types";
import type { Overflowing } from "./generate-the-cerfa.usecase";
import { useMeasure } from "./measure.hook";
import { StrictTextEditor } from "./StrictTextEditor";
import { StrictEntriesService } from "./strict-entries.service";

export type Drafts = Readonly<Record<string, string>>;

export type StrictTextEdits = {
  readonly drafts: Drafts;
  readonly onEdit: (entry: string, text: string) => void;
  readonly onValidate: (entry: string) => void;
};

type Editor = {
  readonly entry: string;
  readonly strict: Strict;
  readonly text: string;
  readonly fallback: number;
};

export function editorsOf(
  cerfa: Cerfa<CerfaDto>,
  dto: CerfaDto,
  drafts: Drafts,
  overflowing: readonly Overflowing[] | undefined,
): Editor[] {
  return StrictEntriesService.of(cerfa).flatMap(({ entry, strict }) => {
    const overflow = overflowing?.find((found) => found.entry === entry);
    const draft = drafts[entry];
    if (draft === undefined && !overflow) return [];
    const text = draft ?? StrictEntriesService.textOf(dto, entry);
    return [{ entry, strict, text, fallback: overflow?.maximum ?? 0 }];
  });
}

export function StrictTexts({
  cerfa,
  editors,
  edits,
}: {
  cerfa: Cerfa<CerfaDto>;
  editors: readonly Editor[];
  edits: StrictTextEdits;
}) {
  const measure = useMeasure(cerfa, editors.length > 0);
  return editors.map(({ entry, strict, text, fallback }) => (
    <StrictTextEditor
      key={entry}
      strict={strict}
      text={text}
      measured={measure?.(entry, text) ?? estimate(text, fallback)}
      onEdit={(edited) => edits.onEdit(entry, edited)}
      onValidate={() => edits.onValidate(entry)}
    />
  ));
}

function estimate(text: string, maximum: number): StrictMeasure {
  return { fits: false, maximum: maximum || Array.from(text).length };
}
