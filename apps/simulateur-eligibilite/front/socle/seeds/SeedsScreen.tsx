// L'écran des seeds, chargé à la demande.
//
// Ce fichier est le seul du module dans le bundle initial. Il ne doit importer
// ni le catalogue ni le tableau (`tooling/verifier-bundle.ts` le vérifie).

import { lazy, type ReactElement, Suspense, useEffect, useState } from "react";
import type { Seed } from "../../../core/socle/simulation";
import type { Model } from "../model.types";

type Props = {
  /** Le modèle dont on rejoue les seeds. */
  model: Model;
  onOpen: (seed: Seed) => void;
  onBack: () => void;
};

export function SeedsScreen({
  model,
  onOpen,
  onBack,
}: Props): ReactElement | null {
  const seeds = useCatalogue(model);
  if (!seeds) return null;
  return (
    <Suspense fallback={null}>
      <Seeds seeds={seeds} model={model} onOpen={onOpen} onBack={onBack} />
    </Suspense>
  );
}

// ---- implémentation ----

// Chargé à la demande : le tableau reste hors du bundle initial. Seul le service
// produit y accède.
const Seeds = lazy(() =>
  import("./Seeds").then((m) => ({
    default: m.Seeds,
  })),
);

/** Ce qui est attendu n'est pas encore arrivé. */
type Pending = undefined;

// Le catalogue du modèle, demandé à l'ouverture de l'écran.
function useCatalogue(model: Model): readonly Seed[] | Pending {
  const [seeds, setSeeds] = useState<readonly Seed[]>();
  useEffect(() => {
    let active = true;
    model.core.seeds().then((catalogue) => {
      // L'écran a pu être quitté entre-temps.
      if (active) setSeeds(catalogue);
    });
    return () => {
      active = false;
    };
  }, [model]);
  return seeds;
}
