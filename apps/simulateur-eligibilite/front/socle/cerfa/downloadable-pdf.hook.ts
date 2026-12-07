// Le PDF d'un cerfa, généré dès le montage, à moins qu'il n'arrive déjà prêt,
// et ce qu'en font ses deux actions, l'imprimer et le télécharger. Une action
// sur un PDF prêt se fait aussitôt.
// Qui prépare le document avant de l'afficher le génère de la même façon
// (`useGeneration`), puis le lui remet.
// Après un échec, le clic génère à nouveau le PDF : l'action attend la nouvelle
// tentative, puis se fait sur son PDF, une fois le document prêt signalé
// (`useAwaitedAction`). Le document quitté entre-temps ne fait plus rien.

import { type RefObject, useEffect, useRef, useState } from "react";
import type { CerfaDto } from "../../../core/socle/cerfa";
import type { Cerfa } from "./cerfa.types";
import { useCerfaUseCases } from "./cerfa-use-cases-in-the-tree.hook";
import type { CerfaUseCases } from "./container";
import type { GeneratedCerfa } from "./generate-the-cerfa.usecase";

/** L'issue d'une génération : un PDF prêt, non vide, ou un échec. */
export type Settled =
  | ({ status: "ready" } & GeneratedCerfa)
  | { status: "failed" };

/** Ce qui est attendu n'est pas encore arrivé. */
export type Pending = undefined;

/** Ce qu'une action fait du PDF. */
export type PdfAction = "print" | "download";

/** Aucune action n'attend de PDF. */
type NoAction = null;

/** L'action qu'une nouvelle tentative fait attendre. */
export type AwaitedAction = RefObject<PdfAction | NoAction>;

/** Un PDF déjà généré pour ce document : il ne se génère pas au montage. */
export type Prepared = GeneratedCerfa | undefined;

/** Génère un cerfa hors de son document : une issue, jamais un rejet. */
export function useGeneration() {
  const useCases = useCerfaUseCases();
  return <Dto extends CerfaDto>(
    cerfa: Cerfa<Dto>,
    dto: Dto,
    preview: boolean,
  ): Promise<Settled> => generate(useCases, cerfa, dto, preview);
}

/**
 * Le PDF, généré dès le montage, ou `prepared` s'il arrive prêt. `retry` le
 * génère à nouveau, sans aperçu, et y fait attendre une action.
 */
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

/**
 * L'action qu'une nouvelle tentative faisait attendre, faite sur le PDF prêt.
 * À appeler après les signaux du document prêt : `act` est celle du rendu où
 * il l'est.
 */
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

// ---- implémentation ----

// Une génération qui ne rejette jamais : son échec est un état de l'écran. Un
// PDF vide n'est pas prêt.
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

// Une génération en cours, ou un PDF arrivé prêt.
type Attempt = Promise<Settled> | Settled;

// L'issue de `attempt`, une fois arrivée : celle d'une autre tentative ne
// compte pas.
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
