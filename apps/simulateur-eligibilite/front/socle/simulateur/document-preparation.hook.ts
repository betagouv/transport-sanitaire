// La préparation du document, depuis la dernière page du complément : son PDF
// se génère pendant que la page attend, et le résultat du cerfa ne s'ouvre
// qu'avec lui. Une génération ratée laisse la page et ses saisies, et se
// retente sans rien revalider. Le journal reçoit chaque génération ratée.
//
// Une préconisation sans cerfa n'a rien à préparer : son résultat s'ouvre
// aussitôt. Une préparation quittée, ou remplacée, ne mène plus nulle part.

import { useEffect, useRef, useState } from "react";
import type { Simulation } from "../../../core/socle/simulation";
import { useDocumentTracking } from "../analytics";
import { type GeneratedCerfa, useGeneration } from "../cerfa";
import type { Model } from "../model.types";
import { BoundCerfaService } from "./screens/bound-cerfa.service";

/** Le PDF d'une préconisation sans cerfa : aucun. */
type NoDocument = undefined;

/** Rien ne se prépare. */
type Idle = undefined;

/** Ce qui se prépare : la simulation qui s'ouvrira, et où en est son PDF. */
type Preparing = {
  /** La simulation validée, au cerfa, que le PDF prêt ouvrira. */
  readonly target: Simulation;
  readonly status: "pending" | "failed";
};

export type DocumentPreparation = {
  readonly preparing: Preparing | Idle;
  /** Génère le PDF de `target`, puis l'ouvre. */
  readonly prepare: (target: Simulation) => void;
  /** Génère à nouveau le PDF de la préparation ratée. */
  readonly retry: () => void;
};

/** `onReady` : le PDF de `target` est prêt, ou elle n'en a pas. */
export function useDocumentPreparation(
  model: Model,
  onReady: (target: Simulation, pdf: GeneratedCerfa | NoDocument) => void,
): DocumentPreparation {
  const generate = useGeneration();
  const { failed } = useDocumentTracking([]);
  const [preparing, setPreparing] = useState<Preparing>();
  const latest = useLatestRun();
  const prepare = (target: Simulation) => {
    const bound = boundTo(model, target);
    if (!bound) return onReady(target, undefined);
    const run = latest.start();
    setPreparing({ target, status: "pending" });
    generate(bound.cerfa, bound.dto, bound.preview).then((settled) => {
      if (!latest.is(run)) return;
      if (settled.status === "failed") {
        failed();
        return setPreparing({ target, status: "failed" });
      }
      setPreparing(undefined);
      onReady(target, settled);
    });
  };
  const retry = () => preparing && prepare(preparing.target);
  return { preparing, prepare, retry };
}

// ---- implémentation ----

// La dernière génération lancée : les autres, et celles d'un écran quitté, ne
// comptent plus.
function useLatestRun() {
  const latest = useRef<object | null>(null);
  useEffect(
    () => () => {
      latest.current = null;
    },
    [],
  );
  return {
    start: () => {
      const run = {};
      latest.current = run;
      return run;
    },
    is: (run: object) => latest.current === run,
  };
}

// Le cerfa de cette simulation, son DTO aux textes validés, et s'il n'est
// qu'un aperçu : un texte s'y réécrit encore.
function boundTo(model: Model, target: Simulation) {
  const context = target.resultContext(target.stage.completedAt);
  const bound = BoundCerfaService.of(model, context);
  if (!bound) return null;
  const { accepted, drafts } = target.edits;
  return {
    cerfa: bound.cerfa,
    dto: BoundCerfaService.dtoOf(bound, context, accepted),
    preview: Object.keys(drafts).length > 0,
  };
}
