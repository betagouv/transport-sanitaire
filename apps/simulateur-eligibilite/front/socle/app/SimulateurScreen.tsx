import type { ComponentProps } from "react";
import type { ScenarioReplay } from "../../../core/socle/simulation";
import { AnalyticsProvider } from "../analytics";
import { Simulateur } from "../simulateur";
import { Container } from "../ui";
import { Footer } from "./Footer";
import "./simulateur-screen.css";

type Props = ComponentProps<typeof Simulateur> & {
  replay: ScenarioReplay | null;
};

export function SimulateurScreen({ replay, ...props }: Props) {
  return (
    <div className="socle-screen">
      <Container>
        {replay ? (
          <AnalyticsProvider value={null}>
            {replay.warning && (
              <p className="fr-text--sm fr-mb-2w fr-no-print" role="status">
                {replay.warning}
              </p>
            )}
            <Simulateur {...props} resumedSimulation={replay.simulation} />
          </AnalyticsProvider>
        ) : (
          <Simulateur {...props} />
        )}
      </Container>
      <Footer />
    </div>
  );
}
