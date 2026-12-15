import { type ChangeEvent, useRef, useState } from "react";
import {
  ReplayScenario,
  type ScenarioReplay,
} from "../../../core/socle/simulation";
import type { Model } from "../model.types";
import { ToolButton } from "./DeveloperTools";

type Props = {
  model: Model;
  onReplay: (replay: ScenarioReplay) => void;
};

export function ReplayScenarioButton(props: Props) {
  const { input, choose, read, message } = useScenarioFile(props);
  return (
    <>
      <ToolButton onClick={choose}>Rejouer un cas</ToolButton>
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        aria-label="Fichier de recette JSON"
        hidden
        onChange={read}
      />
      {message && (
        <p className="fr-error-text fr-my-0" role="alert">
          {message}
        </p>
      )}
    </>
  );
}

function useScenarioFile({ model, onReplay }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const loading = useRef(false);
  const [message, setMessage] = useState("");
  const choose = () => {
    if (!loading.current) input.current?.click();
  };
  const read = async ({ currentTarget }: ChangeEvent<HTMLInputElement>) => {
    const file = currentTarget.files?.[0];
    currentTarget.value = "";
    if (!file || loading.current) return;
    loading.current = true;
    setMessage("");
    try {
      const replay = await readScenarioFile(file, model);
      if (input.current) onReplay(replay);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : String(error));
    } finally {
      loading.current = false;
    }
  };
  return { input, choose, read, message };
}

async function readScenarioFile(file: File, model: Model) {
  if (file.size > 1024 * 1024) throw new Error("Le fichier dépasse 1 Mo.");
  return new ReplayScenario(model.core).execute(await file.text());
}
