// @vitest-environment node

import { describe, expect, it } from "vitest";
import type { Configuration } from "../../../server/configuration.types.ts";
import { adaptersFor, createContainer } from "../../../server/container.ts";
import { BUILD } from "../journal/evenements.ts";

const JETON = "un-jeton-de-test-d-au-moins-32-caracteres";

const CONFIGURATION: Configuration = {
  port: 3000,
  grist: { cleApi: "cle", docUrl: "https://grist.example/api/docs/doc" },
  journal: undefined,
  journalReadToken: JETON,
  environment: "test",
  build: BUILD,
  daterLesPremieresSimulations: false,
};

const avec = (changements: Partial<Configuration>): Configuration => ({
  ...CONFIGURATION,
  ...changements,
});

describe("ce que le conteneur assemble", () => {
  it("lit les diffusions dès que Grist est configuré, sans le traitement horaire", () => {
    const container = createContainer(adaptersFor(CONFIGURATION));

    expect(container.diffusionsReadingController).toBeDefined();
    expect(container.daterLesPremieresSimulations).toBeUndefined();
  });

  it("ne lit pas les diffusions sans jeton, ni sans Grist", () => {
    const sansJeton = createContainer(
      adaptersFor(avec({ journalReadToken: undefined })),
    );
    const sansGrist = createContainer(adaptersFor(avec({ grist: undefined })));

    expect(sansJeton.diffusionsReadingController).toBeUndefined();
    expect(sansGrist.diffusionsReadingController).toBeUndefined();
  });

  it("date les premières simulations quand le flag est posé, et jamais sans Grist", () => {
    const avecFlag = createContainer(
      adaptersFor(avec({ daterLesPremieresSimulations: true })),
    );
    const sansGrist = createContainer(
      adaptersFor(
        avec({ grist: undefined, daterLesPremieresSimulations: true }),
      ),
    );

    expect(avecFlag.daterLesPremieresSimulations).toBeDefined();
    expect(sansGrist.daterLesPremieresSimulations).toBeUndefined();
  });
});
