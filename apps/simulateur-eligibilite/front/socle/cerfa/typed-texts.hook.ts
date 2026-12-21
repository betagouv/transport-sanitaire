import { useState } from "react";
import type { CerfaDto } from "../../../core/socle/cerfa";
import type { Cerfa, TypedText } from "./cerfa.types";
import { TypedParts } from "./typed-parts.vo";

type TypedValues = Readonly<Record<string, string>>;
type ValuesByEntry = Readonly<Record<string, TypedValues>>;

type NotTypedParts = undefined;

type PartsSource = {
  readonly partsOf: (entry: string) => TypedValues | NotTypedParts;
};

type TypeTarget<Edits> = {
  readonly type: (entry: string, parts: TypedValues, text: string) => Edits;
};

type TypedTextBlock = {
  readonly entry: string;
  readonly typed: TypedText;
  readonly parts: TypedParts;
  readonly onEdit: (name: string, value: string) => void;
};

export type TypedTextsReview = {
  readonly blocks: readonly TypedTextBlock[];
  readonly blocked: boolean;
  readonly commit: <Edits extends TypeTarget<Edits>>(edits: Edits) => Edits;
};

type NoTypedTexts = undefined;

type Review = {
  readonly wanted: boolean;
  readonly of: <Edits extends PartsSource>(
    edits: Edits,
  ) => TypedTextsReview | NoTypedTexts;
};

export function useTypedTexts(cerfa: Cerfa<CerfaDto> | null): Review {
  const entries = cerfa ? typedIn(cerfa) : [];
  const [edited, setEdited] = useState<ValuesByEntry>({});
  const of: Review["of"] = (edits) => {
    if (entries.length === 0) return undefined;
    const blocks = entries.map(({ entry, typed }) =>
      blockOf(entry, typed, edits, edited, setEdited),
    );
    return {
      blocks,
      blocked: blocks.some(({ parts }) => parts.blocked),
      commit: (target) => typedCommit(blocks, target),
    };
  };
  return { wanted: entries.length > 0, of };
}

type SetEdited = (update: (previous: ValuesByEntry) => ValuesByEntry) => void;

function blockOf(
  entry: string,
  typed: TypedText,
  edits: PartsSource,
  edited: ValuesByEntry,
  setEdited: SetEdited,
): TypedTextBlock {
  const stored = edits.partsOf(entry);
  const values = edited[entry] ?? stored ?? {};
  return {
    entry,
    typed,
    parts: TypedParts.of(typed, values),
    onEdit: (name: string, value: string) =>
      setEdited((previous) => ({
        ...previous,
        [entry]: { ...(previous[entry] ?? stored ?? {}), [name]: value },
      })),
  };
}

function typedCommit<Edits extends TypeTarget<Edits>>(
  blocks: readonly TypedTextBlock[],
  target: Edits,
): Edits {
  return blocks.reduce(
    (done, { entry, parts }) => done.type(entry, parts.values, parts.text()),
    target,
  );
}

function typedIn(cerfa: Cerfa<CerfaDto>) {
  return Object.entries(cerfa.fields).flatMap(([entry, binding]) =>
    "typed" in binding && binding.typed
      ? [{ entry, typed: binding.typed }]
      : [],
  );
}
