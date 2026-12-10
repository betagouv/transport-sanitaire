import { lazy, Suspense, useEffect, useState } from "react";
import type { Seed } from "../../../core/socle/simulation";
import type { Model } from "../model.types";

type Props = {
  model: Model;
  onOpen: (seed: Seed) => void;
  onBack: () => void;
};

export function SeedsScreen({ model, onOpen, onBack }: Props) {
  const seeds = useCatalogue(model);
  if (!seeds) return null;
  return (
    <Suspense fallback={null}>
      <Seeds seeds={seeds} model={model} onOpen={onOpen} onBack={onBack} />
    </Suspense>
  );
}

const Seeds = lazy(() =>
  import("./Seeds").then((m) => ({
    default: m.Seeds,
  })),
);

type Pending = undefined;

function useCatalogue(model: Model): readonly Seed[] | Pending {
  const [seeds, setSeeds] = useState<readonly Seed[]>();
  useEffect(() => {
    let active = true;
    model.core.seeds().then((catalogue) => {
      if (active) setSeeds(catalogue);
    });
    return () => {
      active = false;
    };
  }, [model]);
  return seeds;
}
