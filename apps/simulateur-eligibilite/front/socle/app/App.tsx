import type { ComponentProps } from "react";
import { AnalyticsProvider, type AnalyticsUseCases } from "../analytics";
import { type CerfaUseCases, CerfaUseCasesProvider } from "../cerfa";
import {
  DebugTrace,
  DeveloperTools,
  ReplayScenarioButton,
  ToolButton,
  UnlockService,
} from "../developer-tools";

import type { Model } from "../model.types";
import { RattachementScreen } from "../rattachement";
import { SeedsScreen } from "../seeds";
import { type SheetUseCases, SheetUseCasesProvider } from "../simulateur";
import { Container } from "../ui";
import {
  type ModelChoice,
  type Models,
  useModelChoice,
} from "./model-choice.hook";
import { useModelLoading } from "./model-loading.hook";
import type { Navigation } from "./navigation.hook";
import { useNavigation } from "./navigation.hook";
import { SimulateurScreen } from "./SimulateurScreen";

type Props = ScreensProps & {
  analytics?: AnalyticsUseCases;
  cerfa?: CerfaUseCases;
  sheet?: SheetUseCases;
};

type ScreensProps = Pick<
  ComponentProps<typeof RattachementScreen>,
  "referentiel"
> & {
  models: Models;
  developerTools?: boolean;
};

export function App({ analytics, cerfa, sheet, ...screens }: Props) {
  return (
    <AnalyticsProvider value={analytics ?? null}>
      <CerfaUseCasesProvider value={cerfa ?? null}>
        <SheetUseCasesProvider value={sheet ?? null}>
          <Screens {...screens} />
        </SheetUseCasesProvider>
      </CerfaUseCasesProvider>
    </AnalyticsProvider>
  );
}

function Screens({
  models,
  referentiel,
  developerTools = UnlockService.developerToolsUnlocked(),
}: ScreensProps) {
  const navigation = useNavigation();
  const opened = useModelChoice(models);
  const { model, failed } = useModelLoading(opened.source);

  if (navigation.screen === "rattachement")
    return (
      <RattachementScreen
        referentiel={referentiel}
        onRattache={navigation.rattacher}
      />
    );
  if (!model) return <ModelPending failed={failed} />;
  return (
    <AfterRattachement
      model={model}
      navigation={navigation}
      modelChoices={opened.choices}
      developerTools={developerTools}
    />
  );
}

function ModelPending({ failed }: { failed: boolean }) {
  return (
    <Container>
      {failed ? (
        <div className="fr-alert fr-alert--error" role="alert">
          <p>Le simulateur n’a pas pu se charger. Rechargez la page.</p>
        </div>
      ) : (
        <p role="status">Chargement du simulateur…</p>
      )}
    </Container>
  );
}

function AfterRattachement({
  model,
  navigation,
  modelChoices,
  developerTools,
}: {
  model: Model;
  navigation: Navigation;
  modelChoices: ModelChoice[];
  developerTools: boolean;
}) {
  if (navigation.screen === "seeds")
    return (
      <SeedsScreen
        model={model}
        onOpen={navigation.openSeed}
        onBack={navigation.closeTool}
      />
    );
  return (
    <SimulateurScreen
      key={navigation.simulationNumber}
      model={model}
      seedAnswers={navigation.seedAnswers}
      replay={navigation.replay}
      onNewSimulation={navigation.restart}
      showQuestionIds={
        import.meta.env.FF_AFFICHER_IDENTIFIANTS_QUESTIONS === true
      }
      developerToolsPanel={
        developerTools
          ? developerToolsPanel(model, navigation, modelChoices)
          : undefined
      }
      DebugTrace={
        UnlockService.debugTraceUnlocked(developerTools, navigation.structure)
          ? DebugTrace
          : undefined
      }
    />
  );
}

function developerToolsPanel(
  model: Model,
  navigation: Navigation,
  modelChoices: ModelChoice[],
) {
  return (
    <DeveloperTools>
      <ToolButton onClick={navigation.openSeeds}>Seeds</ToolButton>
      <ReplayScenarioButton model={model} onReplay={navigation.openReplay} />
      {modelChoices.map((modelChoice) => (
        <ModelChoiceButton
          key={modelChoice.label}
          modelChoice={modelChoice}
          onChange={navigation.restart}
        />
      ))}
    </DeveloperTools>
  );
}

function ModelChoiceButton({
  modelChoice,
  onChange,
}: {
  modelChoice: ModelChoice;
  onChange: () => void;
}) {
  const change = () => {
    if (modelChoice.active) return;
    modelChoice.choose();
    onChange();
  };
  return (
    <ToolButton onClick={change} pressed={modelChoice.active}>
      {modelChoice.label}
    </ToolButton>
  );
}
