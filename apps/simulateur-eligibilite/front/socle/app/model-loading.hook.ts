import { useEffect, useState } from "react";
import type { Model } from "../model.types";

export type ModelSource = Model | Promise<Model>;

export type ModelLoading = { model?: Model; failed: boolean };

export function useModelLoading(source: ModelSource): ModelLoading {
  const [arrival, setArrival] = useState<Arrival>();

  useEffect(() => {
    if (!(source instanceof Promise)) return;
    let current = true;
    source.then(
      (model) => current && setArrival({ source, model, failed: false }),
      () => current && setArrival({ source, failed: true }),
    );
    return () => {
      current = false;
    };
  }, [source]);

  if (!(source instanceof Promise)) return { model: source, failed: false };
  return arrival?.source === source ? arrival : { failed: false };
}

type Arrival = ModelLoading & { source: Promise<Model> };
