import { type RefObject, useEffect, useRef, useState } from "react";
import type { CerfaDto } from "../../../core/socle/cerfa";
import type { Cerfa } from "./cerfa.types";
import { useCerfaUseCases } from "./cerfa-use-cases-in-the-tree.hook";
import type { CerfaUseCases } from "./container";
import type { GeneratedCerfa } from "./generate-the-cerfa.usecase";

export type Settled =
  | ({ status: "ready" } & GeneratedCerfa)
  | { status: "failed" };

export type Pending = undefined;

export type PdfAction = "print" | "download";

type NoAction = null;

export type AwaitedAction = RefObject<PdfAction | NoAction>;

export type Prepared = GeneratedCerfa | undefined;

export function useGeneration() {
  const useCases = useCerfaUseCases();
  return <Dto extends CerfaDto>(
    cerfa: Cerfa<Dto>,
    dto: Dto,
    preview: boolean,
  ): Promise<Settled> => generate(useCases, cerfa, dto, preview);
}

export function useDownloadablePdf<Dto extends CerfaDto>(
  cerfa: Cerfa<Dto>,
  dto: Dto,
  preview: boolean,
  prepared?: Prepared,
) {
  const useCases = useCerfaUseCases();
  const [downloadablePdf, setDownloadablePdf] = useState<Attempt>(() =>
    prepared
      ? { status: "ready", ...prepared }
      : generate(useCases, cerfa, dto, preview),
  );
  const settled = useSettled(downloadablePdf);
  const awaited: AwaitedAction = useRef<PdfAction | NoAction>(null);
  const retry = (action: PdfAction) => {
    awaited.current = action;
    setDownloadablePdf(generate(useCases, cerfa, dto, false));
  };
  return { settled, retry, awaited };
}

export function useAwaitedAction(
  awaited: AwaitedAction,
  pdf: Blob | Pending,
  act: (action: PdfAction, pdf: Blob) => void,
) {
  // biome-ignore lint/correctness/useExhaustiveDependencies: une action par PDF prêt
  useEffect(() => {
    const action = awaited.current;
    if (!pdf || !action) return;
    awaited.current = null;
    act(action, pdf);
  }, [pdf]);
}

function generate<Dto extends CerfaDto>(
  useCases: CerfaUseCases | null,
  cerfa: Cerfa<Dto>,
  dto: Dto,
  preview: boolean,
): Promise<Settled> {
  if (!useCases) {
    console.error("[cerfa] Aucun cas d'usage du cerfa n'est branché.");
    return Promise.resolve({ status: "failed" });
  }
  return useCases.generateTheCerfa.execute(cerfa, dto, { preview }).then(
    (generated): Settled => {
      if (generated.pdf.size > 0) return { status: "ready", ...generated };
      console.error("[cerfa] Le PDF généré est vide.");
      return { status: "failed" };
    },
    (cause): Settled => {
      console.error("[cerfa] Génération impossible.", cause);
      return { status: "failed" };
    },
  );
}

type Attempt = Promise<Settled> | Settled;

function useSettled(attempt: Attempt): Settled | Pending {
  const [arrived, setArrived] = useState<{ of: Attempt; settled: Settled }>();
  useEffect(() => {
    if (!(attempt instanceof Promise)) return;
    let current = true;
    attempt.then((settled) => {
      if (current) setArrived({ of: attempt, settled });
    });
    return () => {
      current = false;
    };
  }, [attempt]);
  if (!(attempt instanceof Promise)) return attempt;
  return arrived?.of === attempt ? arrived.settled : undefined;
}
