import { useEffect, useRef, useState } from "react";
import type { Simulation } from "../../../core/socle/simulation";
import { useDocumentTracking } from "../analytics";
import { type GeneratedCerfa, useGeneration } from "../cerfa";
import type { Model } from "../model.types";
import { BoundCerfaService } from "./screens/bound-cerfa.service";

type NoDocument = undefined;

type Idle = undefined;

type Preparing = {
  readonly target: Simulation;
  readonly status: "pending" | "failed";
};

export type DocumentPreparation = {
  readonly preparing: Preparing | Idle;
  readonly prepare: (target: Simulation) => void;
  readonly retry: () => void;
};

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
