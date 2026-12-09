import { useState } from "react";
import type { ModelSource } from "./model-loading.hook";

type NamedModel = {
  label: string;
  load: () => ModelSource;
};

export type Models = readonly [NamedModel, ...NamedModel[]];

export type ModelChoice = {
  label: string;
  active: boolean;
  choose: () => void;
};

export type OpenedModel = {
  source: ModelSource;
  choices: ModelChoice[];
};

export function useModelChoice(models: Models): OpenedModel {
  const [opened, setOpened] = useState(() => open(models[0]));
  if (models.length === 1) return { source: opened.source, choices: [] };
  return {
    source: opened.source,
    choices: models.map((model) => ({
      label: model.label,
      active: model.label === opened.label,
      choose: () => setOpened(open(model)),
    })),
  };
}

function open({ label, load }: NamedModel) {
  return { label, source: load() };
}
